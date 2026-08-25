import type { DecisionEntry } from "@/islands/decisionTimeline";

import type { WwydComparison, WwydKnownInformation, WwydStateTransition } from "./types";
import { buildOptionLabels } from "./eligibility";

function formatMoney(n: number): string {
  return `$${n.toLocaleString()}`;
}

export function buildKnownInformation(
  entry: DecisionEntry,
  timelineContext: { islandName: string; minigameName: string },
): WwydKnownInformation {
  const stateLines: string[] = [];
  const before = entry.stateBefore;
  if (before) {
    stateLines.push(`Cash on hand: ${formatMoney(before.money)}`);
    stateLines.push(`Debt: ${formatMoney(before.debt)}`);
    stateLines.push(`Score: ${before.score}`);
    if (before.turn > 0) stateLines.push(`Turn: ${before.turn}`);
  }

  const contextParts = [
    timelineContext.islandName,
    timelineContext.minigameName,
  ].filter(Boolean);

  return {
    contextLine: contextParts.join(" · "),
    stateLines,
    note: "This is what the original player could see before choosing. Outcomes are hidden until reveal.",
  };
}

function buildStateTransition(entry: DecisionEntry): WwydStateTransition | undefined {
  const before = entry.stateBefore;
  const after = entry.stateAfter;
  if (!before || !after) return undefined;
  return {
    money: { before: before.money, after: after.money },
    debt: { before: before.debt, after: after.debt },
    score: { before: before.score, after: after.score },
  };
}

/** Build neutral comparison — records only what the game logged for the taken path. */
export function buildComparison(
  entry: DecisionEntry,
  responderLabel?: string,
): WwydComparison {
  const altLabels = buildOptionLabels(entry).filter(
    (l) => l !== entry.action.chosenLabel,
  );
  const reasoningLines: string[] = [];
  if (entry.causalExplanation) reasoningLines.push(entry.causalExplanation);
  else if (entry.explanation) reasoningLines.push(entry.explanation);
  if (entry.stateDiff) reasoningLines.push(`Recorded impact: ${entry.stateDiff}`);
  if (entry.learningNote) {
    reasoningLines.push(`Learning note (from content): ${entry.learningNote}`);
  }

  const alternatePathsNote =
    altLabels.length > 0
      ? `Other recorded options: ${altLabels.join(" · ")}. Capital only logged the outcome of the path that was taken — not simulated results for paths not chosen.`
      : "No alternate paths were recorded for this moment.";

  let divergenceNote: string | undefined;
  if (responderLabel && responderLabel !== entry.action.chosenLabel) {
    divergenceNote = `You picked "${responderLabel}". The original player picked "${entry.action.chosenLabel}". Different reads — compare reasoning, not a single "right" answer.`;
  } else if (responderLabel) {
    divergenceNote = `You picked the same option as the original player. Same read — compare whether your reasoning matches theirs.`;
  }

  return {
    originalPathSummary: `The original player chose: ${entry.action.chosenLabel}.`,
    stateTransition: buildStateTransition(entry),
    reasoningLines,
    alternatePathsNote,
    divergenceNote,
  };
}

export function buildSituation(entry: DecisionEntry): string {
  const icon = entry.action.eventIcon ? `${entry.action.eventIcon} ` : "";
  return `${icon}${entry.action.eventTitle}`.trim();
}
