import type { IslandSaveV1 } from "../types";
import type { HarborScar } from "../worldMemory";
import { scarOrganId } from "../worldMemory";
import {
  COVE_TAKE_KEY,
  CREDIT_TAKE_KEY,
  PAYCHECK_TAKE_KEY,
} from "../spineTakeFootprints";
import type { DecisionArtifact, SpineTakeKey } from "./types";
import { getTakeDefinition, SPINE_TAKE_DEFINITIONS } from "./takeDefinitions";

const SPINE_KEYS: SpineTakeKey[] = [COVE_TAKE_KEY, PAYCHECK_TAKE_KEY, CREDIT_TAKE_KEY];

function inferTakeKeyFromScar(scar: HarborScar): SpineTakeKey | null {
  const label = scar.label.toLowerCase();
  if (scar.islandId.includes("cove") || label.includes("jar") || label.includes("treat")) {
    return COVE_TAKE_KEY;
  }
  if (
    scar.islandId.includes("paycheck") ||
    label.includes("umbrella") ||
    label.includes("glitter")
  ) {
    return PAYCHECK_TAKE_KEY;
  }
  if (
    scar.islandId.includes("credit") ||
    label.includes("patience") ||
    label.includes("spiral") ||
    label.includes("borrow")
  ) {
    return CREDIT_TAKE_KEY;
  }
  return null;
}

function resolveTakeRecord(
  save: IslandSaveV1,
  takeKey: SpineTakeKey,
): { choiceId: string; label: string } | null {
  const record = save.irreversibleChoices?.[takeKey];
  if (record?.choiceId) {
    return { choiceId: record.choiceId, label: record.label };
  }
  return null;
}

/** Build a shareable decision artifact from the latest plaque scar. */
export function buildDecisionArtifact(
  save: IslandSaveV1,
  scar: HarborScar,
): DecisionArtifact | null {
  let takeKey = inferTakeKeyFromScar(scar);
  if (!takeKey) {
    for (const key of SPINE_KEYS) {
      if (save.irreversibleChoices?.[key]) {
        takeKey = key;
        break;
      }
    }
  }
  if (!takeKey) return null;

  const def = SPINE_TAKE_DEFINITIONS[takeKey];
  const record = resolveTakeRecord(save, takeKey);
  if (!record) return null;

  const chosen = def.options.find((o) => o.id === record.choiceId);
  if (!chosen) return null;

  const alternatives = def.options.filter((o) => o.id !== record.choiceId);

  return {
    artifactId: `art_${scar.id}_${Date.now().toString(36).slice(2, 6)}`,
    scarId: scar.id,
    scarLabel: scar.label,
    islandId: scar.islandId,
    organId: scarOrganId(scar),
    takeKey,
    chosenChoiceId: record.choiceId,
    chosenLabel: chosen.label,
    chosenFootprint: chosen.footprint,
    alternatives,
    createdAt: scar.createdAt || new Date().toISOString(),
  };
}

export function compareAlternatePath(
  artifact: DecisionArtifact,
  alternateChoiceId: string,
): import("./types").AlternateComparison | null {
  const def = getTakeDefinition(artifact.takeKey);
  const chosen = def.options.find((o) => o.id === artifact.chosenChoiceId);
  const alternate = def.options.find((o) => o.id === alternateChoiceId);
  if (!chosen || !alternate) return null;

  return {
    chosen,
    alternate,
    headline: `You picked ${chosen.label}. They would have picked ${alternate.label}.`,
    detail: `${chosen.consequence} · Alternate: ${alternate.consequence}`,
  };
}
