import type { ReactionDefinition } from "./types";

/**
 * Initial contextual reaction vocabulary — domain data, not hardcoded UI copy.
 * Add or retire entries here; inactive entries remain in store for historical counts.
 */
export const REACTION_VOCABULARY: readonly ReactionDefinition[] = [
  {
    id: "smart_move",
    label: "Smart Move",
    shortLabel: "Smart",
    description: "This decision reads as sound under the circumstances.",
    icon: "✓",
    order: 1,
    active: true,
    telemetryTag: "smart_move",
  },
  {
    id: "too_risky",
    label: "Too Risky",
    shortLabel: "Risky",
    description: "The tradeoff feels sharper than the payoff.",
    icon: "⚠",
    order: 2,
    active: true,
    telemetryTag: "too_risky",
  },
  {
    id: "long_term_play",
    label: "Long-Term Play",
    shortLabel: "Long-term",
    description: "This choice optimizes for later, not just now.",
    icon: "↗",
    order: 3,
    active: true,
    telemetryTag: "long_term_play",
  },
  {
    id: "i_would_negotiate",
    label: "I Would Negotiate",
    shortLabel: "Negotiate",
    description: "There was room to push back or reframe the deal.",
    icon: "⇄",
    order: 4,
    active: true,
    telemetryTag: "i_would_negotiate",
  },
  {
    id: "people_over_profit",
    label: "People Over Profit",
    shortLabel: "People",
    description: "Human cost outweighed the spreadsheet.",
    icon: "♥",
    order: 5,
    active: true,
    telemetryTag: "people_over_profit",
  },
  {
    id: "great_recovery",
    label: "Great Recovery",
    shortLabel: "Recovery",
    description: "Turning this around took real discipline.",
    icon: "↺",
    order: 6,
    active: true,
    telemetryTag: "great_recovery",
  },
  {
    id: "i_tried_this",
    label: "I Tried This",
    shortLabel: "Tried",
    description: "I've been in a similar spot before.",
    icon: "◎",
    order: 7,
    active: true,
    telemetryTag: "i_tried_this",
  },
  {
    id: "what_if",
    label: "What If?",
    shortLabel: "What if",
    description: "An alternate path still feels worth exploring.",
    icon: "?",
    order: 8,
    active: true,
    telemetryTag: "what_if",
  },
  {
    id: "teach_me",
    label: "Teach Me",
    shortLabel: "Teach",
    description: "I'd like to understand how you thought this through.",
    icon: "✦",
    order: 9,
    active: true,
    telemetryTag: "teach_me",
  },
  {
    id: "unexpected",
    label: "Unexpected",
    shortLabel: "Unexpected",
    description: "The outcome surprised me — in a good or bad way.",
    icon: "✧",
    order: 10,
    active: true,
    telemetryTag: "unexpected",
  },
] as const;

const byId = new Map(REACTION_VOCABULARY.map((r) => [r.id, r]));

export function getActiveReactionVocabulary(): ReactionDefinition[] {
  return [...REACTION_VOCABULARY]
    .filter((r) => r.active)
    .sort((a, b) => a.order - b.order);
}

export function getReactionDefinition(id: string): ReactionDefinition | undefined {
  return byId.get(id);
}

export function isValidReactionId(id: string): boolean {
  const def = byId.get(id);
  return Boolean(def?.active);
}
