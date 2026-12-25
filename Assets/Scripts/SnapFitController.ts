import { Interactable } from "InteractionKit.lspkg/Components/Interaction/Interactable/Interactable";
import { InteractorEvent } from "InteractionKit.lspkg/Core/Interactor/InteractorEvent";
import WorldCameraFinderProvider from "InteractionKit.lspkg/Providers/CameraProvider/WorldCameraFinderProvider";

const BOX_MESH = requireAsset("../SnapFitAssets/SnapFit_Box.mesh") as RenderMesh;
const CYL_MESH = requireAsset("../SnapFitAssets/SnapFit_Cylinder.mesh") as RenderMesh;
const CONE_MESH = requireAsset("../SnapFitAssets/SnapFit_Cone.mesh") as RenderMesh;
const PBR_MAT = requireAsset("../SnapFitAssets/SnapFit_PBR.mat") as Material;
const UNLIT_MAT = requireAsset("../SnapFitAssets/SnapFit_Unlit.mat") as Material;

const SNAP_SFX = requireAsset("../GeneratedSFX/snap.wav") as AudioTrackAsset;
const CHIME_SFX = requireAsset("../GeneratedSFX/chime.wav") as AudioTrackAsset;
const SUCCESS_SFX = requireAsset("../GeneratedSFX/success.wav") as AudioTrackAsset;

export type SnapFitState =
  | "IDLE"
  | "STEP_1_TABLETOP"
  | "STEP_2_LEGS"
  | "STEP_3_SHELF"
  | "STEP_4_FLIP"
  | "BUILT";

interface PartRecord {
  name: string;
  wrapper: SceneObject;
  glow: SceneObject;
  ghost: SceneObject;
  interactable: Interactable;
  loosePos: vec3;
  looseRot: quat;
  assembledLocalPos: vec3;
  assembledLocalRot: quat;
  snapped: boolean;
}

@component
export class SnapFitController extends BaseScriptComponent {
  public currentState: SnapFitState = "IDLE";
  public attachedLegs: number = 0;
  public chimePlayCount: number = 0;

  private root!: SceneObject;
  private benchObj!: SceneObject;
  private assemblyPivot!: SceneObject;

  private startButton!: SceneObject;
  private startButtonMat!: Material;
  private flipButton!: SceneObject;
  private flipButtonMat!: Material;
  private resetButton!: SceneObject;
  private resetButtonMat!: Material;

  private stepCard!: SceneObject;
  private stepCardText!: Text;
  private dotMats: Material[] = [];

  private builtGroup!: SceneObject;
  private directionArrow!: SceneObject;
  private arrowMat!: Material;

  private snapAudio!: AudioComponent;
  private chimeAudioObj!: SceneObject;
  private chimeAudio!: AudioComponent;
  private successAudio!: AudioComponent;

  private tableTop!: PartRecord;
  private legs: PartRecord[] = [];
  private lowerShelf!: PartRecord;
  private allParts: PartRecord[] = [];

  private glowMats: Material[] = [];
  private ghostMats: Material[] = [];

  private boxUnitSize: vec3 = vec3.one();
  private cylUnitSize: vec3 = vec3.one();
  private coneUnitSize: vec3 = vec3.one();

  private cameraProvider!: WorldCameraFinderProvider;
  private outOfViewTimer: number = 0;
  private chimeCooldown: number = 0;

  private isFlipping: boolean = false;
  private flipProgress: number = 0;
  private readonly FLIP_DURATION: number = 0.65;
  // Bench top surface at y = -34 cm, z = -132 cm. Side table height = 34 cm (top 2 cm + legs 32 cm).
  // Pivot at center of assembly: y = -34 + 17 = -17 cm, z = -130 cm.
  private readonly BENCH_Y: number = -34;
  private readonly PIVOT_POS: vec3 = new vec3(0, -17, -130);

  private activeDragPart: PartRecord | null = null;

  onAwake(): void {
    this.root = this.getSceneObject();
    this.cameraProvider = WorldCameraFinderProvider.getInstance();

    this.measureMeshUnits();
    this.setupAudio();
    this.buildWorkbench();
    this.buildAssemblyPivot();
    this.buildParts();
    this.buildUI();
    this.buildDirectionArrow();

    this.applyIdleState();

    this.createEvent("OnStartEvent").bind(() => {
      this.wireInteractions();
      print("[SnapFit] Ready in IDLE state");
    });

    this.createEvent("UpdateEvent").bind(() => {
      this.onUpdate(getDeltaTime());
    });
  }

  private measureMeshUnits(): void {
    const measure = (m: RenderMesh): vec3 => {
      const sz = m.aabbMax.sub(m.aabbMin);
      return new vec3(
        Math.abs(sz.x) > 0.001 ? Math.abs(sz.x) : 1,
        Math.abs(sz.y) > 0.001 ? Math.abs(sz.y) : 1,
        Math.abs(sz.z) > 0.001 ? Math.abs(sz.z) : 1
      );
    };
    this.boxUnitSize = measure(BOX_MESH);
    this.cylUnitSize = measure(CYL_MESH);
    this.coneUnitSize = measure(CONE_MESH);
  }

  private makePBR(r: number, g: number, b: number, roughness = 0.55, metallic = 0.05): Material {
    const m = PBR_MAT.clone();
    m.mainPass.baseColor = new vec4(r, g, b, 1.0);
    if (m.mainPass.roughness !== undefined) m.mainPass.roughness = roughness;
    if (m.mainPass.metallic !== undefined) m.mainPass.metallic = metallic;
    return m;
  }

  private makeUnlit(r: number, g: number, b: number, a = 1.0, transparent = false): Material {
    const m = UNLIT_MAT.clone();
    m.mainPass.baseColor = new vec4(r, g, b, a);
    if (transparent || a < 0.99) {
      m.mainPass.blendMode = BlendMode.Normal;
      m.mainPass.depthWrite = false;
    }
    return m;
  }

  private addBoxVisual(parent: SceneObject, name: string, sizeCm: vec3, mat: Material, localPos = vec3.zero()): SceneObject {
    const obj = global.scene.createSceneObject(name);
    obj.setParent(parent);
    obj.getTransform().setLocalPosition(localPos);
    obj.getTransform().setLocalScale(new vec3(
      sizeCm.x / this.boxUnitSize.x,
      sizeCm.y / this.boxUnitSize.y,
      sizeCm.z / this.boxUnitSize.z
    ));
    const rmv = obj.createComponent("Component.RenderMeshVisual") as RenderMeshVisual;
    rmv.mesh = BOX_MESH;
    rmv.mainMaterial = mat;
    return obj;
  }

  private addCylinderVisual(parent: SceneObject, name: string, diameterCm: number, heightCm: number, mat: Material, localPos = vec3.zero()): SceneObject {
    const obj = global.scene.createSceneObject(name);
    obj.setParent(parent);
    obj.getTransform().setLocalPosition(localPos);
    obj.getTransform().setLocalScale(new vec3(
      diameterCm / this.cylUnitSize.x,
      heightCm / this.cylUnitSize.y,
      diameterCm / this.cylUnitSize.z
    ));
    const rmv = obj.createComponent("Component.RenderMeshVisual") as RenderMeshVisual;
    rmv.mesh = CYL_MESH;
    rmv.mainMaterial = mat;
    return obj;
  }

  private addConeVisual(parent: SceneObject, name: string, diameterCm: number, heightCm: number, mat: Material, localPos = vec3.zero()): SceneObject {
    const obj = global.scene.createSceneObject(name);
    obj.setParent(parent);
    obj.getTransform().setLocalPosition(localPos);
    obj.getTransform().setLocalScale(new vec3(
      diameterCm / this.coneUnitSize.x,
      heightCm / this.coneUnitSize.y,
      diameterCm / this.coneUnitSize.z
    ));
    const rmv = obj.createComponent("Component.RenderMeshVisual") as RenderMeshVisual;
    rmv.mesh = CONE_MESH;
    rmv.mainMaterial = mat;
    return obj;
  }

  private addBoxColliderAndInteractable(wrapper: SceneObject, sizeCm: vec3): Interactable {
    const col = wrapper.createComponent("Physics.ColliderComponent") as ColliderComponent;
    const shape = Shape.createBoxShape();
    shape.size = sizeCm;
    col.shape = shape;
    col.fitVisual = false;
    const interactable = wrapper.createComponent(Interactable.getTypeName()) as Interactable;
    return interactable;
  }

  private createWorldText(parent: SceneObject, name: string, content: string, size: number, color: vec4, localPos: vec3): { obj: SceneObject; text: Text } {
    const obj = global.scene.createSceneObject(name);
    obj.setParent(parent);
    obj.getTransform().setLocalPosition(localPos);
    const t = obj.createComponent("Component.Text") as Text;
    t.text = content;
    t.size = size;
    t.horizontalAlignment = HorizontalAlignment.Center;
    t.verticalAlignment = VerticalAlignment.Center;
    t.textFill.color = color;
    return { obj, text: t };
  }

  private setupAudio(): void {
    const makeAudio = (name: string, track: AudioTrackAsset, spatial = false): { obj: SceneObject; comp: AudioComponent } => {
      const o = global.scene.createSceneObject(name);
      o.setParent(this.root);
      const a = o.createComponent("Component.AudioComponent") as AudioComponent;
      a.audioTrack = track;
      a.volume = 0.85;
      a.playbackMode = Audio.PlaybackMode.LowLatency;
      if (spatial && a.spatialAudio) {
        a.spatialAudio.enabled = true;
      }
      return { obj: o, comp: a };
    };
    this.snapAudio = makeAudio("SnapAudio", SNAP_SFX, false).comp;
    const chime = makeAudio("ChimeAudio", CHIME_SFX, true);
    this.chimeAudioObj = chime.obj;
    this.chimeAudio = chime.comp;
    this.successAudio = makeAudio("SuccessAudio", SUCCESS_SFX, false).comp;
  }

  private buildWorkbench(): void {
    this.benchObj = global.scene.createSceneObject("Workbench");
    this.benchObj.setParent(this.root);
    this.benchObj.getTransform().setLocalPosition(new vec3(0, this.BENCH_Y - 2, -132));

    const topMat = this.makePBR(0.62, 0.47, 0.34, 0.68, 0.04);
    const trimMat = this.makePBR(0.45, 0.33, 0.24, 0.72, 0.06);
    const matMat = this.makeUnlit(0.35, 0.78, 0.95, 0.28, true);

    // Workbench top: 120 x 4 x 60 cm (top face at y = BENCH_Y = -34)
    this.addBoxVisual(this.benchObj, "BenchTop", new vec3(120, 4, 60), topMat, vec3.zero());
    // Subtle glowing assembly zone guide mat in center (40 x 0.3 x 40 cm)
    this.addBoxVisual(this.benchObj, "AssemblyMat", new vec3(40, 0.3, 40), matMat, new vec3(0, 2.2, 2));

    // 4 bench legs (90 cm total height)
    const lx = 54, lz = 24;
    for (const [ix, iz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      this.addBoxVisual(this.benchObj, "BenchLeg", new vec3(5, 86, 5), trimMat, new vec3(ix * lx, -45, iz * lz));
    }
  }

  private buildAssemblyPivot(): void {
    this.assemblyPivot = global.scene.createSceneObject("TableAssembly");
    this.assemblyPivot.setParent(this.root);
    this.assemblyPivot.getTransform().setLocalPosition(this.PIVOT_POS);
    this.assemblyPivot.getTransform().setLocalRotation(quat.quatIdentity());
  }

  private buildPart(
    name: string,
    ghostName: string,
    sizeCm: vec3,
    woodMat: Material,
    loosePos: vec3,
    looseRot: quat,
    assembledLocalPos: vec3,
    assembledLocalRot: quat,
    colliderPad: vec3
  ): PartRecord {
    const wrapper = global.scene.createSceneObject(name);
    wrapper.setParent(this.root);
    wrapper.getTransform().setLocalPosition(loosePos);
    wrapper.getTransform().setLocalRotation(looseRot);

    this.addBoxVisual(wrapper, name + "_Visual", sizeCm, woodMat);

    const glowMat = this.makeUnlit(1.0, 0.82, 0.22, 0.46, true);
    this.glowMats.push(glowMat);
    const glow = this.addBoxVisual(wrapper, name + "_Glow", sizeCm.add(new vec3(2.0, 2.0, 2.0)), glowMat);
    glow.enabled = false;

    const interactable = this.addBoxColliderAndInteractable(wrapper, sizeCm.add(colliderPad));

    const ghost = global.scene.createSceneObject(ghostName);
    ghost.setParent(this.assemblyPivot);
    ghost.getTransform().setLocalPosition(assembledLocalPos);
    ghost.getTransform().setLocalRotation(assembledLocalRot);
    const ghostMat = this.makeUnlit(0.32, 0.86, 1.0, 0.38, true);
    this.ghostMats.push(ghostMat);
    this.addBoxVisual(ghost, ghostName + "_Visual", sizeCm.add(new vec3(0.8, 0.8, 0.8)), ghostMat);
    ghost.enabled = false;

    return {
      name, wrapper, glow, ghost, interactable,
      loosePos, looseRot, assembledLocalPos, assembledLocalRot,
      snapped: false,
    };
  }

  private buildParts(): void {
    const oakMat = this.makePBR(0.92, 0.72, 0.46, 0.46, 0.04);
    const mapleMat = this.makePBR(0.96, 0.82, 0.58, 0.42, 0.04);
    const shelfMat = this.makePBR(0.86, 0.65, 0.42, 0.50, 0.04);

    // Side table: 36 x 36 x 34 cm (tabletop 36x2x36, legs 3.5x32x3.5, shelf 32x2x32)
    // Fits 100% cleanly inside the narrow SPECS 32x37 FOV!
    this.tableTop = this.buildPart(
      "TableTop", "Ghost_TableTop",
      new vec3(36, 2, 36), oakMat,
      new vec3(-38, this.BENCH_Y + 1, -130), quat.quatIdentity(),
      // Pivot y = -17 -> local y = -16 -> world y = -33 (rests on bench y = -34)
      new vec3(0, -16, 0), quat.quatIdentity(),
      new vec3(3, 8, 3)
    );

    const flatRot = quat.fromEulerAngles(0, 0, Math.PI / 2);
    const corners: [number, number][] = [[-14, -14], [14, -14], [-14, 14], [14, 14]];
    this.legs = [];
    for (let i = 0; i < 4; i++) {
      const [cx, cz] = corners[i];
      const leg = this.buildPart(
        "Leg" + (i + 1), "Ghost_Leg" + (i + 1),
        new vec3(3.5, 32, 3.5), mapleMat,
        new vec3(38, this.BENCH_Y + 1.8, -110 - i * 5.2), flatRot,
        // Assembled upright on upside-down tabletop: local y = +1 -> world y = -16 (spans y = -32 to 0)
        new vec3(cx, 1, cz), quat.quatIdentity(),
        new vec3(6, 5, 6)
      );
      this.legs.push(leg);
    }

    // LowerShelf at back-right of bench
    this.lowerShelf = this.buildPart(
      "LowerShelf", "Ghost_Shelf",
      new vec3(32, 2, 32), shelfMat,
      new vec3(38, this.BENCH_Y + 1, -144), quat.quatIdentity(),
      // Halfway up the 32 cm legs: local y = +1 -> world y = -16
      new vec3(0, 1, 0), quat.quatIdentity(),
      new vec3(3, 8, 3)
    );

    this.allParts = [this.tableTop, ...this.legs, this.lowerShelf];
  }

  private buildButton(name: string, label: string, pos: vec3, color: vec4): { obj: SceneObject; mat: Material } {
    const btn = global.scene.createSceneObject(name);
    btn.setParent(this.root);
    btn.getTransform().setLocalPosition(pos);

    const mat = this.makeUnlit(color.x, color.y, color.z, color.w, true);
    this.addBoxVisual(btn, name + "_Back", new vec3(22, 8.5, 1.4), mat, vec3.zero());
    const trimMat = this.makeUnlit(1.0, 1.0, 1.0, 0.45, true);
    this.addBoxVisual(btn, name + "_Trim", new vec3(22.8, 9.3, 0.4), trimMat, new vec3(0, 0, -0.7));

    this.createWorldText(btn, name + "_Label", label, 115, new vec4(1, 1, 1, 1), new vec3(0, 0, 1.2));
    this.addBoxColliderAndInteractable(btn, new vec3(24, 11, 5));
    return { obj: btn, mat };
  }

  private buildUI(): void {
    const start = this.buildButton("StartButton", "Start", new vec3(0, -10, -112), new vec4(0.14, 0.78, 0.66, 0.96));
    this.startButton = start.obj;
    this.startButtonMat = start.mat;

    this.stepCard = global.scene.createSceneObject("StepCard");
    this.stepCard.setParent(this.root);
    this.stepCard.getTransform().setLocalPosition(new vec3(0, 4, -115));

    const cardBg = this.makeUnlit(0.20, 0.32, 0.48, 0.94, true);
    this.addBoxVisual(this.stepCard, "StepCard_Bg", new vec3(28, 12, 0.8), cardBg, vec3.zero());
    const accent = this.makeUnlit(0.36, 0.88, 1.0, 0.98, false);
    this.addBoxVisual(this.stepCard, "StepCard_Accent", new vec3(28, 1.0, 0.9), accent, new vec3(0, 5.8, 0.1));

    const txt = this.createWorldText(this.stepCard, "StepCardText", "1 · Tabletop", 76, new vec4(1, 1, 1, 1), new vec3(0, 1.6, 0.9));
    this.stepCardText = txt.text;

    this.dotMats = [];
    for (let i = 0; i < 4; i++) {
      const dm = this.makeUnlit(0.48, 0.62, 0.78, 0.90, false);
      this.dotMats.push(dm);
      const dot = this.addCylinderVisual(this.stepCard, "Dot" + (i + 1), 2.3, 0.6, dm, new vec3(-6.6 + i * 4.4, -3.2, 0.8));
      dot.getTransform().setLocalRotation(quat.fromEulerAngles(Math.PI / 2, 0, 0));
    }
    this.stepCard.enabled = false;

    const flip = this.buildButton("FlipButton", "Flip", new vec3(0, 12, -112), new vec4(0.96, 0.60, 0.16, 0.96));
    this.flipButton = flip.obj;
    this.flipButtonMat = flip.mat;
    this.flipButton.enabled = false;

    this.builtGroup = global.scene.createSceneObject("BuiltGroup");
    this.builtGroup.setParent(this.root);
    this.builtGroup.getTransform().setLocalPosition(new vec3(0, 7, -122));

    const badgeBg = this.makeUnlit(0.16, 0.72, 0.54, 0.95, true);
    this.addBoxVisual(this.builtGroup, "BuiltBadgeBg", new vec3(22, 8.5, 0.8), badgeBg, new vec3(-13, 0, 0));
    this.createWorldText(this.builtGroup, "BuiltLabel", "Built!", 115, new vec4(1, 1, 1, 1), new vec3(-13, 0, 1.0));
    this.builtGroup.enabled = false;

    const reset = this.buildButton("ResetButton", "Reset", new vec3(13, 7, -122), new vec4(0.22, 0.64, 0.94, 0.96));
    this.resetButton = reset.obj;
    this.resetButtonMat = reset.mat;
    this.resetButton.enabled = false;
  }

  private buildDirectionArrow(): void {
    this.directionArrow = global.scene.createSceneObject("DirectionArrow");
    this.directionArrow.setParent(this.root);
    this.arrowMat = this.makeUnlit(1.0, 0.78, 0.18, 0.98, false);
    const head = this.addConeVisual(this.directionArrow, "ArrowHead", 4.2, 6.0, this.arrowMat, new vec3(2.5, 0, 0));
    head.getTransform().setLocalRotation(quat.fromEulerAngles(0, 0, -Math.PI / 2));
    this.addBoxVisual(this.directionArrow, "ArrowShaft", new vec3(4.5, 1.6, 1.6), this.arrowMat, new vec3(-1.6, 0, 0));
    this.directionArrow.enabled = false;
  }

  private wireInteractions(): void {
    const startInt = this.startButton.getComponent(Interactable.getTypeName()) as Interactable;
    if (startInt) {
      startInt.onHoverEnter.add(() => { this.startButtonMat.mainPass.baseColor = new vec4(0.24, 0.90, 0.76, 1.0); });
      startInt.onHoverExit.add(() => { this.startButtonMat.mainPass.baseColor = new vec4(0.14, 0.78, 0.66, 0.96); });
      startInt.onTriggerEnd.add(() => { this.onStartPressed(); });
    }

    const flipInt = this.flipButton.getComponent(Interactable.getTypeName()) as Interactable;
    if (flipInt) {
      flipInt.onHoverEnter.add(() => { this.flipButtonMat.mainPass.baseColor = new vec4(1.0, 0.72, 0.28, 1.0); });
      flipInt.onHoverExit.add(() => { this.flipButtonMat.mainPass.baseColor = new vec4(0.96, 0.60, 0.16, 0.96); });
      flipInt.onTriggerEnd.add(() => { this.onFlipPressed(); });
    }

    const resetInt = this.resetButton.getComponent(Interactable.getTypeName()) as Interactable;
    if (resetInt) {
      resetInt.onHoverEnter.add(() => { this.resetButtonMat.mainPass.baseColor = new vec4(0.34, 0.76, 1.0, 1.0); });
      resetInt.onHoverExit.add(() => { this.resetButtonMat.mainPass.baseColor = new vec4(0.22, 0.64, 0.94, 0.96); });
      resetInt.onTriggerEnd.add(() => { this.onResetPressed(); });
    }

    for (const part of this.allParts) {
      part.interactable.onDragStart.add(() => {
        if (this.getActivePart() === part && !part.snapped) {
          this.activeDragPart = part;
        }
      });
      part.interactable.onDragUpdate.add((e: any) => {
        if (this.activeDragPart !== part || part.snapped) return;
        const delta: vec3 = e && e.dragVector ? e.dragVector : vec3.zero();
        const cur = part.wrapper.getTransform().getWorldPosition();
        const next = cur.add(delta);
        part.wrapper.getTransform().setWorldPosition(next);
        const targetPos = part.ghost.getTransform().getWorldPosition();
        if (next.distance(targetPos) <= 12.0) {
          this.activeDragPart = null;
          this.snapPart(part);
        }
      });
      part.interactable.onDragEnd.add(() => {
        if (this.activeDragPart === part && !part.snapped) {
          this.activeDragPart = null;
          this.snapPart(part);
        }
      });
      part.interactable.onTriggerEnd.add((_e: InteractorEvent) => {
        if (this.getActivePart() === part && !part.snapped) {
          this.activeDragPart = null;
          this.snapPart(part);
        }
      });
    }
  }

  private getActivePart(): PartRecord | null {
    if (this.currentState === "STEP_1_TABLETOP") return this.tableTop;
    if (this.currentState === "STEP_2_LEGS") return this.legs[this.attachedLegs] || null;
    if (this.currentState === "STEP_3_SHELF") return this.lowerShelf;
    return null;
  }

  private setDots(filledCount: number): void {
    for (let i = 0; i < this.dotMats.length; i++) {
      this.dotMats[i].mainPass.baseColor =
        i < filledCount
          ? new vec4(0.30, 0.96, 0.62, 1.0)
          : new vec4(0.48, 0.62, 0.78, 0.88);
    }
  }

  private placeStepCardNear(worldTarget: vec3, label: string, filledDots: number): void {
    this.stepCardText.text = label;
    this.setDots(filledDots);
    const cx = Math.max(-11, Math.min(11, worldTarget.x * 0.32));
    const cy = Math.max(-6, Math.min(12, worldTarget.y + 18));
    const cz = -120;
    this.stepCard.getTransform().setWorldPosition(new vec3(cx, cy, cz));
    this.stepCard.enabled = true;
  }

  private hideAllHighlights(): void {
    for (const p of this.allParts) {
      p.glow.enabled = false;
      p.ghost.enabled = false;
    }
  }

  private applyIdleState(): void {
    this.currentState = "IDLE";
    this.attachedLegs = 0;
    this.isFlipping = false;
    this.flipProgress = 0;
    this.outOfViewTimer = 0;
    this.chimeCooldown = 0;

    this.assemblyPivot.getTransform().setLocalPosition(this.PIVOT_POS);
    this.assemblyPivot.getTransform().setLocalRotation(quat.quatIdentity());

    for (const p of this.allParts) {
      p.snapped = false;
      p.wrapper.setParent(this.root);
      p.wrapper.getTransform().setLocalPosition(p.loosePos);
      p.wrapper.getTransform().setLocalRotation(p.looseRot);
      p.glow.enabled = false;
      p.ghost.enabled = false;
    }

    this.startButton.enabled = true;
    this.stepCard.enabled = false;
    this.flipButton.enabled = false;
    this.builtGroup.enabled = false;
    this.resetButton.enabled = false;
    this.directionArrow.enabled = false;
  }

  private onStartPressed(): void {
    if (this.currentState !== "IDLE") return;
    this.startButton.enabled = false;
    this.enterStep1();
  }

  private enterStep1(): void {
    this.currentState = "STEP_1_TABLETOP";
    this.hideAllHighlights();
    this.tableTop.glow.enabled = true;
    this.tableTop.ghost.enabled = true;
    this.placeStepCardNear(this.tableTop.loosePos, "1 · Tabletop", 0);
    this.outOfViewTimer = 0;
    print("[SnapFit] State -> STEP_1_TABLETOP");
  }

  private enterStep2Leg(index: number): void {
    this.currentState = "STEP_2_LEGS";
    this.attachedLegs = index;
    this.hideAllHighlights();
    const leg = this.legs[index];
    leg.glow.enabled = true;
    leg.ghost.enabled = true;
    this.placeStepCardNear(leg.loosePos, "2 · Attach legs", index);
    this.outOfViewTimer = 0;
    print("[SnapFit] State -> STEP_2_LEGS (" + index + "/4)");
  }

  private enterStep3(): void {
    this.currentState = "STEP_3_SHELF";
    this.hideAllHighlights();
    this.lowerShelf.glow.enabled = true;
    this.lowerShelf.ghost.enabled = true;
    this.placeStepCardNear(this.lowerShelf.loosePos, "3 · Lower shelf", 4);
    this.outOfViewTimer = 0;
    print("[SnapFit] State -> STEP_3_SHELF");
  }

  private enterStep4(): void {
    this.currentState = "STEP_4_FLIP";
    this.hideAllHighlights();
    this.directionArrow.enabled = false;
    this.placeStepCardNear(new vec3(0, 6, -118), "4 · Flip", 4);
    this.flipButton.getTransform().setWorldPosition(new vec3(0, 10, -110));
    this.flipButton.enabled = true;
    print("[SnapFit] State -> STEP_4_FLIP");
  }

  private snapPart(part: PartRecord): void {
    part.snapped = true;
    part.glow.enabled = false;
    part.ghost.enabled = false;
    part.wrapper.setParent(this.assemblyPivot);
    part.wrapper.getTransform().setLocalPosition(part.assembledLocalPos);
    part.wrapper.getTransform().setLocalRotation(part.assembledLocalRot);
    this.directionArrow.enabled = false;
    this.outOfViewTimer = 0;

    if (!isNull(this.snapAudio)) {
      this.snapAudio.play(1);
    }
    print("[SnapFit] Snapped " + part.name);

    if (part === this.tableTop) {
      this.enterStep2Leg(0);
    } else if (this.legs.indexOf(part) >= 0) {
      this.attachedLegs++;
      this.setDots(this.attachedLegs);
      if (this.attachedLegs < 4) {
        this.enterStep2Leg(this.attachedLegs);
      } else {
        this.enterStep3();
      }
    } else if (part === this.lowerShelf) {
      this.enterStep4();
    }
  }

  private onFlipPressed(): void {
    if (this.currentState !== "STEP_4_FLIP" || this.isFlipping) return;
    this.stepCard.enabled = false;
    this.flipButton.enabled = false;
    this.isFlipping = true;
    this.flipProgress = 0;
    print("[SnapFit] Flipping table upright");
  }

  private enterBuiltState(): void {
    this.isFlipping = false;
    this.currentState = "BUILT";
    this.assemblyPivot.getTransform().setLocalPosition(this.PIVOT_POS);
    this.assemblyPivot.getTransform().setLocalRotation(quat.fromEulerAngles(Math.PI, 0, 0));
    this.builtGroup.enabled = true;
    this.resetButton.enabled = true;
    this.directionArrow.enabled = false;
    if (!isNull(this.successAudio)) {
      this.successAudio.play(1);
    }
    print("[SnapFit] State -> BUILT");
  }

  private onResetPressed(): void {
    if (this.currentState !== "BUILT") return;
    this.applyIdleState();
    if (!isNull(this.snapAudio)) {
      this.snapAudio.play(1);
    }
    print("[SnapFit] Reset -> IDLE");
  }

  private onUpdate(dt: number): void {
    const t = getTime();

    const glowAlpha = 0.36 + 0.18 * Math.sin(t * 4.5);
    for (const gm of this.glowMats) {
      gm.mainPass.baseColor = new vec4(1.0, 0.82, 0.22, glowAlpha);
    }
    const ghostAlpha = 0.30 + 0.14 * Math.sin(t * 3.2);
    for (const ghm of this.ghostMats) {
      ghm.mainPass.baseColor = new vec4(0.32, 0.86, 1.0, ghostAlpha);
    }

    const camTr = this.cameraProvider ? this.cameraProvider.getTransform() : null;
    if (camTr && this.stepCard.enabled) {
      const camPos = camTr.getWorldPosition();
      const cardPos = this.stepCard.getTransform().getWorldPosition();
      const dir = camPos.sub(cardPos);
      dir.y = 0;
      if (dir.length > 0.01) {
        const yaw = Math.atan2(dir.x, dir.z);
        this.stepCard.getTransform().setWorldRotation(quat.fromEulerAngles(0, yaw, 0));
      }
    }

    if (this.isFlipping) {
      this.flipProgress = Math.min(1, this.flipProgress + dt / this.FLIP_DURATION);
      const ease = this.flipProgress < 0.5
        ? 2 * this.flipProgress * this.flipProgress
        : 1 - Math.pow(-2 * this.flipProgress + 2, 2) / 2;
      const angle = ease * Math.PI;
      const lift = Math.sin(ease * Math.PI) * 14.0;
      this.assemblyPivot.getTransform().setLocalPosition(this.PIVOT_POS.add(new vec3(0, lift, 0)));
      this.assemblyPivot.getTransform().setLocalRotation(quat.fromEulerAngles(angle, 0, 0));
      if (this.flipProgress >= 1) {
        this.enterBuiltState();
      }
    }

    const active = this.getActivePart();
    if (camTr && active && !active.snapped) {
      const camPos = camTr.getWorldPosition();
      const camFwd = camTr.back;
      const camRight = camTr.right;
      const camUp = camTr.up;
      const partPos = active.wrapper.getTransform().getWorldPosition();
      const toPart = partPos.sub(camPos);
      const dist = toPart.length;
      if (dist > 0.01) {
        const toPartN = toPart.uniformScale(1 / dist);
        const dot = camFwd.dot(toPartN);
        if (dot < 0.88) {
          this.outOfViewTimer += dt;
          if (this.chimeCooldown > 0) this.chimeCooldown -= dt;
          if (this.outOfViewTimer >= 0.4) {
            this.directionArrow.enabled = true;
            const rx = toPartN.dot(camRight);
            const ry = toPartN.dot(camUp);
            const ang = Math.atan2(ry, rx);
            const edgeR = 14.0;
            const arrowWorld = camPos
              .add(camFwd.uniformScale(55))
              .add(camRight.uniformScale(Math.cos(ang) * edgeR))
              .add(camUp.uniformScale(Math.sin(ang) * (edgeR * 0.7)));
            this.directionArrow.getTransform().setWorldPosition(arrowWorld);
            const camRot = camTr.getWorldRotation();
            this.directionArrow.getTransform().setWorldRotation(camRot.multiply(quat.fromEulerAngles(0, 0, ang)));

            if (this.chimeCooldown <= 0) {
              this.chimeCooldown = 4.0;
              this.chimePlayCount++;
              this.chimeAudioObj.getTransform().setWorldPosition(partPos);
              if (!isNull(this.chimeAudio)) {
                this.chimeAudio.play(1);
              }
              print("[SnapFit] CHIME_PLAYED count=" + this.chimePlayCount);
            }
          }
        } else {
          this.outOfViewTimer = 0;
          this.directionArrow.enabled = false;
        }
      }
    } else {
      this.outOfViewTimer = 0;
      this.directionArrow.enabled = false;
    }
  }
}


