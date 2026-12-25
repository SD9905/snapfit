import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { DefaultLeafInteractor } from "Leaf.lspkg/Interactors/interactor/DefaultLeafInteractor";
import { findInteractableByName } from "Leaf.lspkg/Interactors/InteractableUtils";
import { findSceneObjectByName, nextFrame, sleep } from "Leaf.lspkg/Utils/common/Utils";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import WorldCameraFinderProvider from "InteractionKit.lspkg/Providers/CameraProvider/WorldCameraFinderProvider";
import { getController } from "./TestHelpers";

@component
export class Criterion5OutOfViewAndResetScenario extends Scenario {
  async run(): Promise<void> {
    const interactor = new DefaultLeafInteractor();
    const ctrl = getController();
    await interactor.trigger(findInteractableByName("StartButton"));
    await nextFrame();

    // Temporarily pause DeviceTracking so camera rotation holds during out-of-view check
    const camObj = WorldCameraFinderProvider.getInstance().getComponent().getSceneObject();
    const dtComp = camObj.getComponent("Component.DeviceTracking") as DeviceTracking;
    const camTr = camObj.getTransform();
    const origRot = camTr.getWorldRotation();
    if (dtComp) dtComp.enabled = false;
    camTr.setWorldRotation(quat.fromEulerAngles(0, -Math.PI / 2, 0));
    await sleep(650);

    expect(findSceneObjectByName("DirectionArrow").enabled).toBe(true);
    expect(ctrl.chimePlayCount).toBeGreaterThan(0);

    camTr.setWorldRotation(origRot);
    if (dtComp) dtComp.enabled = true;
    await nextFrame();

    await interactor.trigger(findInteractableByName("TableTop"));
    await nextFrame();
    for (let i = 1; i <= 4; i++) {
      await interactor.trigger(findInteractableByName("Leg" + i));
      await nextFrame();
    }
    await interactor.trigger(findInteractableByName("LowerShelf"));
    await nextFrame();
    await interactor.trigger(findInteractableByName("FlipButton"));
    await sleep(900);
    await interactor.trigger(findInteractableByName("ResetButton"));
    await nextFrame();

    expect(ctrl.currentState).toBe("IDLE");
    expect(findSceneObjectByName("StartButton").enabled).toBe(true);
    expect(findSceneObjectByName("BuiltGroup").enabled).toBe(false);
    const ttPos = findSceneObjectByName("TableTop").getTransform().getLocalPosition();
    expect(ttPos.x).toBeCloseTo(-38, 0);
  }
}