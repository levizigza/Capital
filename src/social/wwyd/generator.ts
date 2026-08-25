import { v4 as uuidv4 } from "uuid";

import type { DecisionEntry, DecisionTimeline } from "@/islands/decisionTimeline";
import { reactionTargetFromDecision } from "@/social/reactions";

import { buildComparison, buildKnownInformation, buildSituation } from "./comparison";
import { buildOptionLabels, entryIndexForTimestamp, isEligibleDecisionEntry } from "./eligibility";
import type { WwydChallenge, WwydOption } from "./types";

function shuffleOptions<T>(items: T[]): T[] {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j]!, next[i]!];
  }
  return next;
}

function buildOptions(labels: string[]): WwydOption[] {
  const shuffled = shuffleOptions(labels);
  return shuffled.map((label, index) => ({
    id: `opt_${index}_${label.slice(0, 12).replace(/\W/g, "").toLowerCase() || "choice"}`,
    label,
  }));
}

export function stableDecisionId(timelineId: string, entryTimestamp: string): string {
  return reactionTargetFromDecision({ timelineId, entryTimestamp }).decisionId!;
}

export function generateWwydChallenge(
  timeline: DecisionTimeline,
  entry: DecisionEntry,
): WwydChallenge | null {
  if (!isEligibleDecisionEntry(entry)) return null;

  const labels = buildOptionLabels(entry);
  const options = buildOptions(labels);
  const originalOption =
    options.find((o) => o.label === entry.action.chosenLabel) ?? options[0]!;
  const decisionId = stableDecisionId(timeline.id, entry.timestamp);
  const entryIndex = entryIndexForTimestamp(timeline, entry.timestamp);

  return {
    id: `wwyd_${uuidv4().replace(/-/g, "")}`,
    runId: timeline.id,
    decisionId,
    timelineId: timeline.id,
    entryTimestamp: entry.timestamp,
    entryIndex: entryIndex >= 0 ? entryIndex : 0,
    situation: buildSituation(entry),
    options,
    knownInformation: buildKnownInformation(entry, timeline.context),
    originalOptionId: originalOption.id,
    originalChoiceLabel: entry.action.chosenLabel,
    comparison: buildComparison(entry),
    createdAt: new Date().toISOString(),
  };
}

export function generateWwydChallengeFromTimeline(
  timeline: DecisionTimeline,
  entryIndex?: number,
): WwydChallenge | null {
  const entry =
    entryIndex !== undefined
      ? timeline.entries[entryIndex]
      : timeline.entries
          .filter(isEligibleDecisionEntry)
          .sort((a, b) => (b.impactScore ?? 0) - (a.impactScore ?? 0))[0];
  if (!entry) return null;
  return generateWwydChallenge(timeline, entry);
}
