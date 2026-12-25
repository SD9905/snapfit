import { scenariosIndex } from "Leaf.lspkg/Scenarios/decorator/ScenarioIndexDecorator";
import { ScenarioMetadata } from "Leaf.lspkg/Scenarios/scenario/ScenarioMetadata";
import { Criterion1StartScenario } from "./Criterion1StartScenario";
import { Criterion2TabletopScenario } from "./Criterion2TabletopScenario";
import { Criterion3LegsScenario } from "./Criterion3LegsScenario";
import { Criterion4ShelfFlipBuiltScenario } from "./Criterion4ShelfFlipBuiltScenario";
import { Criterion5OutOfViewAndResetScenario } from "./Criterion5OutOfViewAndResetScenario";

@component
export class LeafIndex extends BaseScriptComponent {
  @scenariosIndex
  static scenariosIndex: ScenarioMetadata[] = [
    { id: "criterion_1_start", typename: Criterion1StartScenario.getTypeName() },
    { id: "criterion_2_tabletop", typename: Criterion2TabletopScenario.getTypeName() },
    { id: "criterion_3_legs", typename: Criterion3LegsScenario.getTypeName() },
    { id: "criterion_4_shelf_flip_built", typename: Criterion4ShelfFlipBuiltScenario.getTypeName() },
    { id: "criterion_5_out_of_view_and_reset", typename: Criterion5OutOfViewAndResetScenario.getTypeName() },
  ];
}