/**
 * Alternate Timeline — design schema only.
 * NOT wired to IslandsApp. See docs/simulation/ALTERNATE_TIMELINE.md
 */

export const ALTERNATE_TIMELINE_SCHEMA_VERSION = 1 as const;

export const FORK_ID_PREFIX = "af" as const;
export const ALTERNATE_TIMELINE_STORE_KEY = "capital_alternate_timelines_v1";
export const IMMUTABLE_RUN_STORE_KEY = "capital_immutable_runs_v1";
export const RNG_TAPE_STORE_KEY = "capital_rng_tape_v1";

export const RNG_POLICIES = ["tape_replay", "seeded_stream", "authored_only"] as const;
export type RngPolicy = (typeof RNG_POLICIES)[number];

export const STOCHASTIC_MODES = [
  "exact",
  "seeded_approximate",
  "authored_only",
  "unsupported",
] as const;
export type StochasticMode = (typeof STOCHASTIC_MODES)[number];

export const FORK_STATUSES = ["draft", "active", "abandoned", "archived"] as const;
export type ForkStatus = (typeof FORK_STATUSES)[number];

export const FEASIBILITY_TIERS = [
  "narrative_only",
  "authored_branch",
  "seeded_replay",
  "mid_run_fork",
  "full_alternate_timeline",
] as const;
export type FeasibilityTier = (typeof FEASIBILITY_TIERS)[number];

/** Documented blockers — see ALTERNATE_TIMELINE.md */
export const FORK_BLOCKERS = [
  "B1_no_immutable_checkpoint",
  "B2_ephemeral_minigame_session",
  "B3_unseeded_production_rng",
  "B4_no_rng_tape",
  "B5_alternatives_lack_effects",
  "B6_split_source_of_truth",
  "B7_synthetic_timeline",
  "B8_version_content_drift",
  "B9_multi_module_stochastic",
  "B10_ui_false_certainty_risk",
] as const;

export type ForkBlockerId = (typeof FORK_BLOCKERS)[number];

export type VersionCompatibility = {
  saveSchema: string;
  simulationEngine: string;
  contentPackHash: string;
  minEngineVersion?: string;
};

export type EconomicSnapshot = {
  capturedAt: string;
  economyPhase: import("@/islands/economy").EconomyPhase;
  economyState: import("@/islands/economy").EconomyState;
  gameState: Pick<
    import("@/mechanics/types").GameState,
    "money" | "score" | "turn" | "flags" | "counters" | "difficulty"
  >;
  /** Debt tracked on decision snapshots (StateSnapshot), not core GameState. */
  debt?: number;
  voyagerLedger?: import("@/islands/voyagerLedger").VoyagerLedger;
};

export type CharacterSnapshot = {
  capturedAt: string;
  displayName: string;
  learningProfileId?: string;
  skillStats?: Record<string, number>;
};

export type SessionSnapshot = {
  capturedAt: string;
  minigameId: string;
  moduleStates: Record<string, unknown>;
  deckDrawCount?: number;
  resolvedEventIds?: string[];
  sessionSeed?: number;
};

export type RngEvent = {
  index: number;
  source: string;
  value: number;
  simTick: number;
};

export type ForkPoint = {
  simTick: number;
  decisionIndex: number;
  economicSnapshot: EconomicSnapshot;
  characterSnapshot: CharacterSnapshot;
  sessionSnapshot?: SessionSnapshot;
};

export type DivergentChoice = {
  optionId: string;
  label: string;
  chosenIndex: number;
};

export type StochasticHandling = {
  mode: StochasticMode;
  disclosure: string;
};

/** Frozen parent run — append-only, never mutated by forks. */
export type ImmutableRunRecord = {
  runId: string;
  schemaVersion: typeof ALTERNATE_TIMELINE_SCHEMA_VERSION;
  timelineId?: string;
  parentTimelineHash: string;
  simulationSeed?: number;
  rngEventLog?: RngEvent[];
  checkpoints: ForkPoint[];
  versionCompatibility: VersionCompatibility;
  completedAt: string;
  createdAt: string;
};

/** Alternate timeline fork — branches from parent without mutating it. */
export type AlternateTimelineFork = {
  forkId: string;
  parentRunId: string;
  forkDecisionId: string;
  schemaVersion: typeof ALTERNATE_TIMELINE_SCHEMA_VERSION;
  versionCompatibility: VersionCompatibility;
  simulationSeed: number;
  rngPolicy: RngPolicy;
  rngTapeCursor?: number;
  rngEventLog?: RngEvent[];
  forkPoint: ForkPoint;
  divergentChoice: DivergentChoice;
  stochasticHandling: StochasticHandling;
  status: ForkStatus;
  createdAt: string;
  openedAt?: string;
};

export type AlternateTimelineStoreV1 = {
  schemaVersion: typeof ALTERNATE_TIMELINE_SCHEMA_VERSION;
  updatedAt: string;
  forks: AlternateTimelineFork[];
  immutableRuns: ImmutableRunRecord[];
};

export type ForkAssessmentContext = {
  hasImmutableCheckpoint: boolean;
  hasSessionSnapshot: boolean;
  hasSeededRng: boolean;
  hasRngTape: boolean;
  hasAlternativeEffectVectors: boolean;
  consequenceEngineConnected: boolean;
  isSyntheticTimeline: boolean;
  contentVersionMatch: boolean;
};

export type ForkAssessment = {
  tier: FeasibilityTier;
  safeToFork: boolean;
  stochasticMode: StochasticMode;
  blockers: ForkBlockerId[];
  playerDisclosure: string;
};
