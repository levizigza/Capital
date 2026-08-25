import { v4 as uuidv4 } from "uuid";

import { mulberry32 } from "@/lib/seededRng";
import { stableStringify, computeContentHashSync } from "@/social/provenance";

import type {
  AlternateTimelineFork,
  DivergentChoice,
  ForkPoint,
  ImmutableRunRecord,
  VersionCompatibility,
} from "./types";
import { ALTERNATE_TIMELINE_SCHEMA_VERSION, FORK_ID_PREFIX } from "./types";
import { assessForkFeasibility, type ForkAssessmentContext } from "./feasibility";

export function createForkId(): string {
  return `${FORK_ID_PREFIX}_${uuidv4().replace(/-/g, "")}`;
}

export function deriveForkSimulationSeed(
  parentSeed: number,
  forkDecisionId: string,
  divergentChoice: DivergentChoice,
): number {
  const hash = computeContentHashSync({
    parentSeed,
    forkDecisionId,
    optionId: divergentChoice.optionId,
  });
  const numeric = parseInt(hash.slice(0, 8), 16);
  return numeric || mulberry32(parentSeed)();
}

export function hashRunRecord(record: Pick<ImmutableRunRecord, "runId" | "checkpoints" | "completedAt">): string {
  return computeContentHashSync(stableStringify(record));
}

export type CreateForkInput = {
  parentRun: ImmutableRunRecord;
  forkDecisionId: string;
  forkPoint: ForkPoint;
  divergentChoice: DivergentChoice;
  feasibility: ForkAssessmentContext;
  versionCompatibility: VersionCompatibility;
  rngPolicy?: AlternateTimelineFork["rngPolicy"];
};

export type CreateForkResult =
  | { ok: true; fork: AlternateTimelineFork }
  | { ok: false; assessment: ReturnType<typeof assessForkFeasibility> };

/**
 * Design-time fork factory — validates feasibility before minting a fork record.
 * Does NOT execute simulation or persist.
 */
export function createAlternateTimelineFork(input: CreateForkInput): CreateForkResult {
  const assessment = assessForkFeasibility(input.feasibility);
  if (!assessment.safeToFork) {
    return { ok: false, assessment };
  }

  const parentSeed = input.parentRun.simulationSeed ?? 0;
  const simulationSeed = deriveForkSimulationSeed(
    parentSeed,
    input.forkDecisionId,
    input.divergentChoice,
  );

  const fork: AlternateTimelineFork = {
    forkId: createForkId(),
    parentRunId: input.parentRun.runId,
    forkDecisionId: input.forkDecisionId,
    schemaVersion: ALTERNATE_TIMELINE_SCHEMA_VERSION,
    versionCompatibility: input.versionCompatibility,
    simulationSeed,
    rngPolicy: input.rngPolicy ?? (assessment.stochasticMode === "exact" ? "tape_replay" : "authored_only"),
    rngTapeCursor: input.parentRun.rngEventLog?.length,
    rngEventLog: input.parentRun.rngEventLog,
    forkPoint: input.forkPoint,
    divergentChoice: input.divergentChoice,
    stochasticHandling: {
      mode: assessment.stochasticMode,
      disclosure: assessment.playerDisclosure,
    },
    status: "draft",
    createdAt: new Date().toISOString(),
  };

  return { ok: true, fork };
}
