import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { DefaultLeafInteractor } from "Leaf.lspkg/Interactors/interactor/DefaultLeafInteractor";
import { findInteractableByName } from "Leaf.lspkg/Interactors/InteractableUtils";
import { findSceneObjectByName, nextFrame } from "Leaf.lspkg/Utils/common/Utils";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { getStepText } from "./TestHelpers";

@component
export class Criterion2TabletopScenario extends Scenario {
  async run(): Promise<void> {
    const interactor = new DefaultLeafInteractor();
    await interactor.trigger(findInteractableByName("StartButton"));
    await nextFrame();
    await interactor.trigger(findInteractableByName("TableTop"));
    await nextFrame();
    expect(findSceneObjectByName("Ghost_TableTop").enabled).toBe(false);
    expect(findSceneObjectByName("Leg1_Glow").enabled).toBe(true);
    expect(findSceneObjectByName("Ghost_Leg1").enabled).toBe(true);
    expect(getStepText()).toBe("2 · Attach legs");
  }
}