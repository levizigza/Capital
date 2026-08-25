import type { DecisionEntry, DecisionTimeline } from "@/islands/decisionTimeline";

/** All choice labels for a decision — chosen path plus recorded alternatives. */
export function buildOptionLabels(entry: DecisionEntry): string[] {
  const labels = [entry.action.chosenLabel, ...entry.alternatives];
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const label of labels) {
    const trimmed = label.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    unique.push(trimmed);
  }
  return unique;
}

/** A decision is eligible when a real fork existed and the original path was recorded. */
export function isEligibleDecisionEntry(entry: DecisionEntry): boolean {
  if (!entry.action.chosenLabel?.trim()) return false;
  return buildOptionLabels(entry).length >= 2;
}

export function pickEligibleEntry(timeline: DecisionTimeline): DecisionEntry | null {
  if (!timeline.completedAt || !timeline.success) return null;
  const eligible = timeline.entries.filter(isEligibleDecisionEntry);
  if (eligible.length === 0) return null;
  return [...eligible].sort((a, b) => (b.impactScore ?? 0) - (a.impactScore ?? 0))[0]!;
}

export function entryIndexForTimestamp(
  timeline: DecisionTimeline,
  timestamp: string,
): number {
  return timeline.entries.findIndex((e) => e.timestamp === timestamp);
}

export function isTimelineEligibleForWwyd(timeline: DecisionTimeline): boolean {
  return pickEligibleEntry(timeline) !== null;
}
