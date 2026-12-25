import { findSceneObjectByName } from "Leaf.lspkg/Utils/common/Utils";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { SnapFitController } from "../Scripts/SnapFitController";

export function getController(): SnapFitController {
  const root = findSceneObjectByName("SnapFitRoot");
  expect(root).toBeTruthy();
  const ctrl = root.getComponent(SnapFitController.getTypeName()) as SnapFitController;
  expect(ctrl).toBeTruthy();
  return ctrl;
}

export function getStepText(): string {
  const o = findSceneObjectByName("StepCardText");
  expect(o).toBeTruthy();
  const t = o.getComponent("Component.Text") as Text;
  return t.text;
}