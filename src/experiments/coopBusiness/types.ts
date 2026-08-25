/**
 * Cooperative Business Experiment — isolated prototype.
 * NOT integrated into main Capital until experiment proves human coop value.
 * Design: docs/experiments/COOP_BUSINESS_EXPERIMENT.md
 */

export const COOP_ROLES = ["finance", "operations", "marketing", "people"] as const;

export type CoopRole = (typeof COOP_ROLES)[number];

export type CoopPlayer = {
  id: string;
  name: string;
  /** Roles this player sees in private briefing (1–2 when playerCount < 4). */
  roles: CoopRole[];
};

export type CoopDecisionOption = {
  id: string;
  label: string;
  summary: string;
};

export type CoopRoleBriefing = {
  role: CoopRole;
  headline: string;
  details: string[];
  /** What this role would prefer — used for contribution scoring, hidden from UI. */
  preferredOptionId: string;
};

export type CoopDecisionDefinition = {
  id: string;
  title: string;
  prompt: string;
  options: CoopDecisionOption[];
  briefings: CoopRoleBriefing[];
  applyChoice: (state: CoopBusinessState, optionId: string) => CoopBusinessState;
};

export type CoopBusinessState = {
  cash: number;
  morale: number;
  capacity: number;
  brand: number;
  runwayMonths: number;
};

export type CoopVote = {
  playerId: string;
  optionId: string;
  votedAt: string;
};

export type CoopRoundRecord = {
  decisionId: string;
  startedAt: string;
  resolvedAt: string;
  decisionTimeMs: number;
  votes: CoopVote[];
  /** True when not all votes matched. */
  hadDisagreement: boolean;
  communicationPromptsTriggered: number;
  winningOptionId: string;
  businessStateAfter: CoopBusinessState;
  /** Roles whose preferred option matched the winning choice. */
  alignedRoles: CoopRole[];
};

export type CoopExperimentPhase =
  | "setup"
  | "briefing"
  | "communicate"
  | "vote"
  | "reveal"
  | "debrief";

export type CoopExperimentSession = {
  sessionId: string;
  startedAt: string;
  playerCount: number;
  players: CoopPlayer[];
  phase: CoopExperimentPhase;
  roundIndex: number;
  /** Index of player currently viewing private briefing. */
  briefingPlayerIndex: number;
  business: CoopBusinessState;
  rounds: CoopRoundRecord[];
  roundStartedAt: string | null;
  /** Per-round vote draft before reveal. */
  pendingVotes: CoopVote[];
  communicationPromptsTotal: number;
  completedAt: string | null;
  desireToPlayAgain: number | null;
};

export const COOP_EXPERIMENT_STORE_KEY = "capital_coop_business_experiment_v1";

export type CoopTelemetryEvent =
  | "coop_experiment_started"
  | "coop_communication_prompt_triggered"
  | "coop_private_briefing_viewed"
  | "coop_decision_vote"
  | "coop_decision_disagreement"
  | "coop_decision_resolved"
  | "coop_experiment_completed";

export type CoopTelemetryRecord = {
  id: string;
  event: CoopTelemetryEvent;
  sessionId: string;
  ts: string;
  payload?: Record<string, string | number | boolean>;
};

export type CoopExperimentMetrics = {
  communication_prompts_triggered: number;
  decision_disagreement_count: number;
  avg_decision_time_ms: number | null;
  role_contribution: Record<CoopRole, number>;
  business_outcome_score: number | null;
  desire_to_play_again: number | null;
  rounds_completed: number;
  sessions: number;
};

export const COOP_ROLE_LABELS: Record<CoopRole, { title: string; icon: string }> = {
  finance: { title: "Finance", icon: "💰" },
  operations: { title: "Operations", icon: "⚙️" },
  marketing: { title: "Marketing", icon: "📣" },
  people: { title: "People", icon: "🤝" },
};
