import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { DefaultLeafInteractor } from "Leaf.lspkg/Interactors/interactor/DefaultLeafInteractor";
import { findInteractableByName } from "Leaf.lspkg/Interactors/InteractableUtils";
import { findSceneObjectByName, nextFrame } from "Leaf.lspkg/Utils/common/Utils";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { getController, getStepText } from "./TestHelpers";

@component
export class Criterion3LegsScenario extends Scenario {
  async run(): Promise<void> {
    const interactor = new DefaultLeafInteractor();
    await interactor.trigger(findInteractableByName("StartButton"));
    await nextFrame();
    await interactor.trigger(findInteractableByName("TableTop"));
    await nextFrame();
    for (let i = 1; i <= 4; i++) {
      await interactor.trigger(findInteractableByName("Leg" + i));
      await nextFrame();
    }
    expect(getController().attachedLegs).toBe(4);
    expect(findSceneObjectByName("LowerShelf_Glow").enabled).toBe(true);
    expect(findSceneObjectByName("Ghost_Shelf").enabled).toBe(true);
    expect(getStepText()).toBe("3 · Lower shelf");
  }
}