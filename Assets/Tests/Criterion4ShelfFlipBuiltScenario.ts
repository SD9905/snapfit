import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { DefaultLeafInteractor } from "Leaf.lspkg/Interactors/interactor/DefaultLeafInteractor";
import { findInteractableByName } from "Leaf.lspkg/Interactors/InteractableUtils";
import { findSceneObjectByName, nextFrame, sleep } from "Leaf.lspkg/Utils/common/Utils";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { getController, getStepText } from "./TestHelpers";

@component
export class Criterion4ShelfFlipBuiltScenario extends Scenario {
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
    await interactor.trigger(findInteractableByName("LowerShelf"));
    await nextFrame();
    expect(getStepText()).toBe("4 · Flip");
    await interactor.trigger(findInteractableByName("FlipButton"));
    await sleep(900);
    expect(findSceneObjectByName("BuiltGroup").enabled).toBe(true);
    expect(findSceneObjectByName("ResetButton").enabled).toBe(true);
    expect(getController().currentState).toBe("BUILT");
  }
}