import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { DefaultLeafInteractor } from "Leaf.lspkg/Interactors/interactor/DefaultLeafInteractor";
import { findInteractableByName } from "Leaf.lspkg/Interactors/InteractableUtils";
import { findSceneObjectByName, nextFrame } from "Leaf.lspkg/Utils/common/Utils";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { getStepText } from "./TestHelpers";

@component
export class Criterion1StartScenario extends Scenario {
  async run(): Promise<void> {
    const interactor = new DefaultLeafInteractor();
    const startBtn = findInteractableByName("StartButton");
    expect(startBtn).toBeTruthy();
    await interactor.trigger(startBtn);
    await nextFrame();
    expect(findSceneObjectByName("TableTop_Glow").enabled).toBe(true);
    expect(findSceneObjectByName("Ghost_TableTop").enabled).toBe(true);
    expect(findSceneObjectByName("StepCard").enabled).toBe(true);
    expect(getStepText()).toBe("1 · Tabletop");
  }
}