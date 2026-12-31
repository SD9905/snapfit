# SnapFit

**A hands-free flat-pack assembly coach for SPECS glasses.**

SnapFit guides someone who is assembling a flat-pack wooden side table at a workbench, with both hands busy. Instead of a paper manual or a phone that has to be picked up, the instructions sit on the parts themselves: the next part glows, and a translucent cyan ghost shows exactly where that part snaps in. A small step card beside the part shows the step number and two or three words, so the builder never has to look away from the work.

## Who it is for

People assembling flat-pack furniture at home or in a workshop, especially first-time builders who keep stopping to check the manual.

## Why SPECS glasses

- **The instructions are in the world.** Parts, ghosts, and step cards sit on a real-size bench, next to the part they are about.
- **Hands and eyes stay on the work.** There is no phone or paper manual to hold, flip, or match to the parts.
- **Guidance follows your view.** If the next part is outside the view, an arrow at the edge of the view points toward it and a spatial chime plays from that direction.

A phone or laptop version would pull attention off the bench. SnapFit keeps the instruction on the part and the destination in place.

In the Lens Studio Preview, the real bench and parts are stood in by a virtual workbench at real size (120 x 60 cm top, 90 cm high) with the loose parts laid out on it.

## The 4-step flow

1. **Tabletop.** Pinch **Start**. The tabletop glows on the left of the bench and a cyan ghost marks where it goes, upside down in the center. Drag the tabletop onto the ghost and it snaps into place.
2. **Attach legs.** The four legs glow one at a time. Drag each leg into its ghost socket. Four progress dots on the step card fill as the legs go in.
3. **Lower shelf.** The lower shelf glows. Drag it onto the ghost between the legs and it snaps in.
4. **Flip.** The step card shows **4 · Flip** with a **Flip** button. Pinch Flip: the table turns upright onto its legs, a short success sound plays, and the **Built!** badge appears with a **Reset** button.

At any point during the build, if the next part stays outside the view, an edge arrow points toward it and a spatial chime plays. Pinching **Reset** in the Built state returns every part to its start position and shows **Start** again.

## Demo video

Demo video (YouTube): [SnapFit — Hands-Free AR Furniture Assembly Coach for SPECS](https://youtu.be/F_9f78U4uic)

## How to run in Lens Studio 5.26

1. Install **Lens Studio 5.26** (or newer 5.26.x).
2. Open `snapfit.esproj` from this folder.
3. Open the **Preview** panel and switch it to **Interactive Preview**.
4. Controls in the Preview:
   - **Click** acts as a pinch (Start, Flip, Reset).
   - **Click and drag** grabs a glowing part and moves it onto its ghost.
   - **WASD** moves, **Q / E** move down and up, and **right-drag** (or hold **Shift**) looks around. Turn slightly away from the bench during step 2 to see the out-of-view arrow and hear the chime.
5. The experience starts in the idle state with the bench, the loose parts, and the **Start** button.

Main logic lives in `Assets/Scripts/SnapFitController.ts`. The generated sound effects are in `Assets/GeneratedSFX/` (`snap.wav`, `chime.wav`, `success.wav`).

## LEAF verification: 5 / 5

The five done criteria from the design brief are covered by LEAF (Lens Environment Automated Framework) scenarios in `Assets/Tests/`, indexed by `LeafIndex.ts`. All five passed in the Lens Studio 5.26 Preview:

| # | Scenario | Checks |
|---|----------|--------|
| 1 | `Criterion1StartScenario` | Launch shows the bench, loose parts, and Start; pinching Start glows the tabletop, shows its ghost, and opens "1 · Tabletop". |
| 2 | `Criterion2TabletopScenario` | Snapping the tabletop moves to step 2: the first leg glows and the card reads "2 · Attach legs". |
| 3 | `Criterion3LegsScenario` | Snapping all 4 legs fills the progress dots and moves to step 3: the shelf glows and the card reads "3 · Lower shelf". |
| 4 | `Criterion4ShelfFlipBuiltScenario` | Snapping the shelf shows "4 · Flip"; pinching Flip turns the table upright and shows "Built!" with Reset. |
| 5 | `Criterion5OutOfViewAndResetScenario` | When the next part is out of view, the arrow points toward it; pinching Reset returns every part to its start and shows Start again. |

To re-run them, open the LEAF panel in Lens Studio and run the scenarios, or run them through the Lens Studio MCP LEAF tools.

## Design process

- **Planned with `plan-lens`.** The experience was designed before any building, and the plan is saved in [`devpost/design-brief.md`](devpost/design-brief.md): the spatial moment, why it belongs on glasses, where things live, the input model, the 4-step flow, and the done criteria.
- **Built with CLAD and the Lens Studio MCP tools.** The scene, interactions (Spectacles Interaction Kit and UI Kit), and scripts were built by driving Lens Studio through its MCP server, following the CLAD skills.
- **Verified with LEAF.** Each done criterion has a LEAF scenario, and all five pass.

## Repository layout

```
snapfit/
├── snapfit.esproj              Lens Studio project
├── Assets/
│   ├── Scene.scene
│   ├── Scripts/SnapFitController.ts
│   ├── Tests/                  LEAF scenarios (5 criteria)
│   ├── GeneratedSFX/           snap.wav, chime.wav, success.wav
│   └── SnapFitAssets/          meshes, materials, textures
├── Packages/                   Lens Studio packages (Interaction Kit, UI Kit, LEAF, ...)
├── devpost/design-brief.md     plan-lens design brief
├── README.md
└── LICENSE
```

## License

MIT License. Copyright (c) 2026 Sara Dana. See [LICENSE](LICENSE).
