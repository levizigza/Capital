import { describe, expect, it } from "vitest";

import {
  assessAuthoredBranchFeasibility,
  assessForkFeasibility,
  assessProductionForkFeasibility,
  assessQaSeededReplayFeasibility,
  createAlternateTimelineFork,
  createForkId,
  deriveForkSimulationSeed,
  parseAlternateTimelineFork,
  parseImmutableRunRecord,
  ALTERNATE_TIMELINE_SCHEMA_VERSION,
} from "@/simulation/alternateTimeline";

describe("alternate timeline schema", () => {
  it("validates a design fork record", () => {
    const fork = sampleFork();
    expect(() => parseAlternateTimelineFork(fork)).not.toThrow();
    expect(fork.schemaVersion).toBe(ALTERNATE_TIMELINE_SCHEMA_VERSION);
    expect(fork.forkId).toMatch(/^af_/);
    expect(fork.parentRunId).toBeTruthy();
    expect(fork.forkDecisionId).toBeTruthy();
    expect(fork.simulationSeed).toBeTypeOf("number");
  });

  it("validates an immutable run record", () => {
    const run = sampleImmutableRun();
    expect(() => parseImmutableRunRecord(run)).not.toThrow();
    expect(run.checkpoints.length).toBeGreaterThan(0);
  });
});

describe("fork feasibility assessment", () => {
  it("blocks production fork today with documented blockers", () => {
    const assessment = assessProductionForkFeasibility();
    expect(assessment.safeToFork).toBe(false);
    expect(assessment.stochasticMode).toBe("unsupported");
    expect(assessment.blockers).toContain("B1_no_immutable_checkpoint");
    expect(assessment.blockers).toContain("B3_unseeded_production_rng");
    expect(assessment.playerDisclosure).toContain("cannot safely");
  });

  it("allows authored-only branch when consequence engine is connected", () => {
    const assessment = assessAuthoredBranchFeasibility();
    expect(assessment.safeToFork).toBe(true);
    expect(assessment.stochasticMode).toBe("authored_only");
    expect(assessment.tier).toBe("authored_branch");
  });

  it("allows full fork only when checkpoint, seed, tape, and effects exist", () => {
    const assessment = assessForkFeasibility({
      hasImmutableCheckpoint: true,
      hasSessionSnapshot: true,
      hasSeededRng: true,
      hasRngTape: true,
      hasAlternativeEffectVectors: true,
      consequenceEngineConnected: true,
      isSyntheticTimeline: false,
      contentVersionMatch: true,
    });
    expect(assessment.safeToFork).toBe(true);
    expect(assessment.tier).toBe("full_alternate_timeline");
    expect(assessment.stochasticMode).toBe("exact");
  });

  it("rejects synthetic chapter timelines", () => {
    const assessment = assessForkFeasibility({
      hasImmutableCheckpoint: true,
      hasSessionSnapshot: true,
      hasSeededRng: true,
      hasRngTape: true,
      hasAlternativeEffectVectors: true,
      consequenceEngineConnected: true,
      isSyntheticTimeline: true,
      contentVersionMatch: true,
    });
    expect(assessment.safeToFork).toBe(false);
    expect(assessment.blockers).toContain("B7_synthetic_timeline");
  });
});

describe("fork factory", () => {
  it("refuses to mint fork when feasibility fails", () => {
    const result = createAlternateTimelineFork({
      parentRun: sampleImmutableRun(),
      forkDecisionId: "de_tl_test_20260825",
      forkPoint: sampleImmutableRun().checkpoints[0]!,
      divergentChoice: { optionId: "opt_wait", label: "Wait", chosenIndex: 1 },
      feasibility: {
        hasImmutableCheckpoint: false,
        hasSessionSnapshot: false,
        hasSeededRng: false,
        hasRngTape: false,
        hasAlternativeEffectVectors: false,
        consequenceEngineConnected: false,
        isSyntheticTimeline: false,
        contentVersionMatch: true,
      },
      versionCompatibility: sampleVersion(),
    });
    expect(result.ok).toBe(false);
  });

  it("derives deterministic fork seeds from parent + decision + choice", () => {
    const a = deriveForkSimulationSeed(42, "de_1", {
      optionId: "opt_a",
      label: "A",
      chosenIndex: 0,
    });
    const b = deriveForkSimulationSeed(42, "de_1", {
      optionId: "opt_b",
      label: "B",
      chosenIndex: 1,
    });
    expect(a).toBeTypeOf("number");
    expect(b).toBeTypeOf("number");
    expect(a).not.toBe(b);
  });

  it("mints fork id with af_ prefix", () => {
    expect(createForkId()).toMatch(/^af_/);
  });
});

function sampleVersion() {
  return {
    saveSchema: "1",
    simulationEngine: "mechanics@design",
    contentPackHash: "abc123",
  };
}

function sampleImmutableRun() {
  return {
    runId: "ru_test_run",
    schemaVersion: ALTERNATE_TIMELINE_SCHEMA_VERSION as 1,
    parentTimelineHash: "hash_parent",
    checkpoints: [sampleForkPoint()],
    versionCompatibility: sampleVersion(),
    completedAt: "2026-08-25T10:00:00.000Z",
    createdAt: "2026-08-25T10:00:00.000Z",
  };
}

function sampleForkPoint() {
  return {
    simTick: 3,
    decisionIndex: 1,
    economicSnapshot: {
      capturedAt: "2026-08-25T10:02:00.000Z",
      economyPhase: "normal" as const,
      economyState: {
        phase: "normal" as const,
        turnsInPhase: 2,
        totalTurns: 2,
        phaseHistory: [{ phase: "normal" as const, startedAtTurn: 0 }],
      },
      gameState: {
        money: 120,
        score: 40,
        turn: 3,
        flags: {},
        counters: {},
        difficulty: "normal" as const,
      },
      debt: 0,
    },
    characterSnapshot: {
      capturedAt: "2026-08-25T10:02:00.000Z",
      displayName: "Sam",
    },
  };
}

function sampleFork() {
  return {
    forkId: "af_sample123",
    parentRunId: "ru_test_run",
    forkDecisionId: "de_tl_test_20260825",
    schemaVersion: ALTERNATE_TIMELINE_SCHEMA_VERSION as 1,
    versionCompatibility: sampleVersion(),
    simulationSeed: 991827364,
    rngPolicy: "authored_only" as const,
    forkPoint: sampleForkPoint(),
    divergentChoice: { optionId: "opt_wait", label: "Wait", chosenIndex: 1 },
    stochasticHandling: {
      mode: "authored_only" as const,
      disclosure: "Authored paths only.",
    },
    status: "draft" as const,
    createdAt: "2026-08-25T10:05:00.000Z",
  };
}
