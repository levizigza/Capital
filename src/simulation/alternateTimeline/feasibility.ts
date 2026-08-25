import type {
  ForkAssessment,
  ForkAssessmentContext,
  ForkBlockerId,
  FeasibilityTier,
  StochasticMode,
} from "./types";

const DISCLOSURE: Record<StochasticMode, string> = {
  exact:
    "This alternate path replays the same random events until your different choice.",
  seeded_approximate:
    "Random events after your choice use a new fair seed — outcomes may differ from a hypothetical replay.",
  authored_only:
    "Only story and ledger paths we authored for this choice are shown — not a full re-simulation.",
  unsupported:
    "Capital cannot safely re-run this moment yet. Try What Would You Do? to compare reads instead.",
};

/**
 * Assess whether a fork is safe for the given context.
 * Returns documented blockers — never claims simulation where infrastructure is missing.
 */
export function assessForkFeasibility(ctx: ForkAssessmentContext): ForkAssessment {
  const blockers: ForkBlockerId[] = [];

  if (!ctx.hasImmutableCheckpoint) blockers.push("B1_no_immutable_checkpoint");
  if (!ctx.hasSessionSnapshot) blockers.push("B2_ephemeral_minigame_session");
  if (!ctx.hasSeededRng) blockers.push("B3_unseeded_production_rng");
  if (!ctx.hasRngTape && !ctx.hasSeededRng) blockers.push("B4_no_rng_tape");
  if (!ctx.hasAlternativeEffectVectors) blockers.push("B5_alternatives_lack_effects");
  if (!ctx.consequenceEngineConnected) blockers.push("B6_split_source_of_truth");
  if (ctx.isSyntheticTimeline) blockers.push("B7_synthetic_timeline");
  if (!ctx.contentVersionMatch) blockers.push("B8_version_content_drift");
  if (!ctx.hasSeededRng) blockers.push("B9_multi_module_stochastic");

  let tier: FeasibilityTier = "narrative_only";
  let stochasticMode: StochasticMode = "unsupported";
  let safeToFork = false;

  if (ctx.isSyntheticTimeline || !ctx.contentVersionMatch) {
    tier = "narrative_only";
    stochasticMode = "unsupported";
  } else if (
    ctx.consequenceEngineConnected &&
    !ctx.hasImmutableCheckpoint &&
    !ctx.hasSessionSnapshot
  ) {
    tier = "authored_branch";
    stochasticMode = "authored_only";
    safeToFork = true;
    blockers.push("B10_ui_false_certainty_risk");
  } else if (
    ctx.hasImmutableCheckpoint &&
    ctx.hasSeededRng &&
    ctx.hasRngTape &&
    ctx.hasSessionSnapshot &&
    ctx.hasAlternativeEffectVectors &&
    ctx.contentVersionMatch &&
    !ctx.isSyntheticTimeline
  ) {
    tier = "full_alternate_timeline";
    stochasticMode = ctx.hasRngTape ? "exact" : "seeded_approximate";
    safeToFork = true;
  } else if (ctx.hasImmutableCheckpoint && ctx.hasSeededRng && ctx.contentVersionMatch) {
    tier = "seeded_replay";
    stochasticMode = "seeded_approximate";
    safeToFork = false;
  } else if (ctx.hasImmutableCheckpoint && ctx.hasSessionSnapshot) {
    tier = "mid_run_fork";
    safeToFork = false;
  }

  if (stochasticMode === "unsupported") {
    blockers.push("B10_ui_false_certainty_risk");
  }

  return {
    tier,
    safeToFork,
    stochasticMode,
    blockers: [...new Set(blockers)],
    playerDisclosure: DISCLOSURE[stochasticMode],
  };
}

/** Current production defaults — all modular minigame forks blocked. */
export function assessProductionForkFeasibility(): ForkAssessment {
  return assessForkFeasibility({
    hasImmutableCheckpoint: false,
    hasSessionSnapshot: false,
    hasSeededRng: false,
    hasRngTape: false,
    hasAlternativeEffectVectors: false,
    consequenceEngineConnected: false,
    isSyntheticTimeline: false,
    contentVersionMatch: true,
  });
}

/** QA harness context — seeded EventDeck test runs only. */
export function assessQaSeededReplayFeasibility(): ForkAssessment {
  return assessForkFeasibility({
    hasImmutableCheckpoint: true,
    hasSessionSnapshot: true,
    hasSeededRng: true,
    hasRngTape: false,
    hasAlternativeEffectVectors: true,
    consequenceEngineConnected: false,
    isSyntheticTimeline: false,
    contentVersionMatch: true,
  });
}

/** Spine Take with consequence engine adapter (Phase 3 target). */
export function assessAuthoredBranchFeasibility(): ForkAssessment {
  return assessForkFeasibility({
    hasImmutableCheckpoint: false,
    hasSessionSnapshot: false,
    hasSeededRng: false,
    hasRngTape: false,
    hasAlternativeEffectVectors: true,
    consequenceEngineConnected: true,
    isSyntheticTimeline: false,
    contentVersionMatch: true,
  });
}
