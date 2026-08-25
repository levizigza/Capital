import {
  COVE_TAKE_KEY,
  CREDIT_TAKE_KEY,
  PAYCHECK_TAKE_KEY,
  creditTakeStanceFootprintPreview,
  paycheckTakeStanceFootprintPreview,
} from "../spineTakeFootprints";
import { COVE_JAR_MONTHLY, COVE_TREAT_MONTHLY } from "../firstFinancialScenario";
import type { SpineTakeKey, TakeDefinition } from "./types";

export const SPINE_TAKE_DEFINITIONS: Record<SpineTakeKey, TakeDefinition> = {
  [COVE_TAKE_KEY]: {
    takeKey: COVE_TAKE_KEY,
    prompt: "Jar before treat, or treat now?",
    socialPrompt: "Look at the life my decisions created. What would you have done?",
    options: [
      {
        id: "save",
        label: "Jar before treat",
        footprint: `Monthly keep +$${COVE_JAR_MONTHLY}/mo · Cove Jar Hold`,
        consequence: "Harbor remembers Coin Hold — steady keep on the ledger.",
      },
      {
        id: "spend",
        label: "Treat now",
        footprint: `Monthly drain −$${COVE_TREAT_MONTHLY}/mo · Cove Treat Tab`,
        consequence: "Harbor remembers the treat — drain shows up in weather and shops.",
      },
    ],
  },
  [PAYCHECK_TAKE_KEY]: {
    takeKey: PAYCHECK_TAKE_KEY,
    prompt: "Umbrella before glitter, or glitter ate the umbrella?",
    socialPrompt: "Look at the life my decisions created. What would you have done?",
    options: [
      {
        id: "protect",
        label: "Umbrella before glitter",
        footprint: paycheckTakeStanceFootprintPreview("protect"),
        consequence: "Harbor kept the loft dry — Clock shelter on the Plinth.",
      },
      {
        id: "spend",
        label: "Glitter ate the umbrella",
        footprint: paycheckTakeStanceFootprintPreview("spend"),
        consequence: "Glitter thins the pouch — Harbor still remembers, and you can rebuild.",
      },
    ],
  },
  [CREDIT_TAKE_KEY]: {
    takeKey: CREDIT_TAKE_KEY,
    prompt: "Wait out the spiral, or borrow now?",
    socialPrompt: "Look at the life my decisions created. What would you have done?",
    options: [
      {
        id: "wait",
        label: "Wait — patience reserve",
        footprint: creditTakeStanceFootprintPreview("wait"),
        consequence: "Spiral Interest Keep respects patience — slower, steadier.",
      },
      {
        id: "borrow",
        label: "Borrow now",
        footprint: creditTakeStanceFootprintPreview("borrow"),
        consequence: "Interest Spiral Tab opens — Harbor names the haste on the Plinth.",
      },
    ],
  },
};

export function getTakeDefinition(takeKey: SpineTakeKey): TakeDefinition {
  return SPINE_TAKE_DEFINITIONS[takeKey];
}
