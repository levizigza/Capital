/**
 * Educational Satisfaction — comprehension-first analytics.
 * Design: docs/design/EDUCATIONAL_SATISFACTION.md
 *
 * Do NOT optimize primarily for session length or streak engagement.
 */

export const SATISFACTION_EVENT_NAMES = [
  "decision_comprehension_confirmed",
  "causal_link_acknowledged",
  "alternate_strategy_attempted",
  "strategy_variant_selected",
  "decision_changed",
  "decision_time",
  "voluntary_scenario_return",
  "reasoning_explained",
  "strategy_improvement_discovered",
] as const;

export type SatisfactionEventName = (typeof SATISFACTION_EVENT_NAMES)[number];

/** Eleven ES signal dimensions — maps to spec table. */
export const SATISFACTION_SIGNAL_DIMENSIONS = [
  "decision_comprehension",
  "causal_understanding",
  "replay_after_failure",
  "alternate_strategy_testing",
  "scenario_completion",
  "voluntary_return",
  "sharing",
  "discussion",
  "remixing",
  "explaining_reasoning",
  "discovering_better_strategy",
] as const;

export type SatisfactionSignalDimension = (typeof SATISFACTION_SIGNAL_DIMENSIONS)[number];

/** Allowlisted payload keys for ES events. */
export const SATISFACTION_PAYLOAD_ALLOWLIST = new Set([
  "sessionId",
  "elapsedMs",
  "screen",
  "concept_id",
  "scenarioId",
  "versionId",
  "creationId",
  "choiceId",
  "strategyId",
  "dwellMs",
  "via",
  "surface",
  "outcome",
  "priorChoiceId",
  "improved",
  "voluntary",
  "source",
  "reasoningTag",
  "collectionId",
  "playerId",
]);

/** Transparent ESI component weights — must sum to 1. Session duration excluded. */
export const ESI_COMPONENT_WEIGHTS: Record<string, number> = {
  decision_comprehension_rate: 0.15,
  causal_understanding_rate: 0.15,
  failure_replay_rate: 0.1,
  strategy_exploration_rate: 0.1,
  scenario_completion_rate: 0.1,
  voluntary_return_rate: 0.15,
  social_learning_index: 0.1,
  reasoning_articulation_rate: 0.05,
  strategy_discovery_rate: 0.1,
};

export const SATISFACTION_PRIMARY_METRICS = [
  "educational_satisfaction_index",
  "decision_comprehension_rate",
  "causal_understanding_rate",
  "failure_replay_rate",
  "strategy_exploration_rate",
  "scenario_completion_rate",
  "voluntary_return_rate",
  "social_learning_index",
  "reasoning_articulation_rate",
  "strategy_discovery_rate",
] as const;

export type SatisfactionPrimaryMetricId = (typeof SATISFACTION_PRIMARY_METRICS)[number];

export type EducationalSatisfactionSnapshot = {
  /** Primary ES KPI — composite; excludes session duration. */
  educational_satisfaction_index: number | null;
  decision_comprehension_rate: number | null;
  causal_understanding_rate: number | null;
  failure_replay_rate: number | null;
  strategy_exploration_rate: number | null;
  scenario_completion_rate: number | null;
  voluntary_return_rate: number | null;
  social_learning_index: number | null;
  reasoning_articulation_rate: number | null;
  strategy_discovery_rate: number | null;
  /** Diagnostic only — never optimize as primary success. */
  mean_session_duration_ms: number | null;
  sessions: number;
  /** Explicit reminder for export / UI. */
  law: string;
};
