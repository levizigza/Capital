import { z } from "zod";

import {
  ALTERNATE_TIMELINE_SCHEMA_VERSION,
  FORK_BLOCKERS,
  FORK_STATUSES,
  RNG_POLICIES,
  STOCHASTIC_MODES,
} from "./types";

export const VersionCompatibilitySchema = z.object({
  saveSchema: z.string().min(1),
  simulationEngine: z.string().min(1),
  contentPackHash: z.string().min(1),
  minEngineVersion: z.string().optional(),
});

export const EconomicSnapshotSchema = z.object({
  capturedAt: z.string(),
  economyPhase: z.enum(["boom", "normal", "recession"]),
  economyState: z.object({
    phase: z.enum(["boom", "normal", "recession"]),
    turnsInPhase: z.number(),
    totalTurns: z.number(),
    phaseHistory: z.array(
      z.object({
        phase: z.enum(["boom", "normal", "recession"]),
        startedAtTurn: z.number(),
      }),
    ),
  }),
  gameState: z.object({
    money: z.number(),
    score: z.number(),
    turn: z.number(),
    flags: z.record(z.string(), z.boolean()),
    counters: z.record(z.string(), z.number()),
    difficulty: z.enum(["easy", "normal", "hard"]),
  }),
  debt: z.number().optional(),
  voyagerLedger: z.unknown().optional(),
});

export const CharacterSnapshotSchema = z.object({
  capturedAt: z.string(),
  displayName: z.string(),
  learningProfileId: z.string().optional(),
  skillStats: z.record(z.string(), z.number()).optional(),
});

export const SessionSnapshotSchema = z.object({
  capturedAt: z.string(),
  minigameId: z.string(),
  moduleStates: z.record(z.string(), z.unknown()),
  deckDrawCount: z.number().optional(),
  resolvedEventIds: z.array(z.string()).optional(),
  sessionSeed: z.number().optional(),
});

export const RngEventSchema = z.object({
  index: z.number().int().nonnegative(),
  source: z.string(),
  value: z.number(),
  simTick: z.number().int().nonnegative(),
});

export const ForkPointSchema = z.object({
  simTick: z.number().int().nonnegative(),
  decisionIndex: z.number().int().nonnegative(),
  economicSnapshot: EconomicSnapshotSchema,
  characterSnapshot: CharacterSnapshotSchema,
  sessionSnapshot: SessionSnapshotSchema.optional(),
});

export const DivergentChoiceSchema = z.object({
  optionId: z.string().min(1),
  label: z.string().min(1),
  chosenIndex: z.number().int().nonnegative(),
});

export const StochasticHandlingSchema = z.object({
  mode: z.enum(STOCHASTIC_MODES),
  disclosure: z.string().min(1),
});

export const ImmutableRunRecordSchema = z.object({
  runId: z.string().min(1),
  schemaVersion: z.literal(ALTERNATE_TIMELINE_SCHEMA_VERSION),
  timelineId: z.string().optional(),
  parentTimelineHash: z.string().min(1),
  simulationSeed: z.number().optional(),
  rngEventLog: z.array(RngEventSchema).optional(),
  checkpoints: z.array(ForkPointSchema),
  versionCompatibility: VersionCompatibilitySchema,
  completedAt: z.string(),
  createdAt: z.string(),
});

export const AlternateTimelineForkSchema = z.object({
  forkId: z.string().min(1),
  parentRunId: z.string().min(1),
  forkDecisionId: z.string().min(1),
  schemaVersion: z.literal(ALTERNATE_TIMELINE_SCHEMA_VERSION),
  versionCompatibility: VersionCompatibilitySchema,
  simulationSeed: z.number(),
  rngPolicy: z.enum(RNG_POLICIES),
  rngTapeCursor: z.number().int().nonnegative().optional(),
  rngEventLog: z.array(RngEventSchema).optional(),
  forkPoint: ForkPointSchema,
  divergentChoice: DivergentChoiceSchema,
  stochasticHandling: StochasticHandlingSchema,
  status: z.enum(FORK_STATUSES),
  createdAt: z.string(),
  openedAt: z.string().optional(),
});

export const AlternateTimelineStoreV1Schema = z.object({
  schemaVersion: z.literal(ALTERNATE_TIMELINE_SCHEMA_VERSION),
  updatedAt: z.string(),
  forks: z.array(AlternateTimelineForkSchema),
  immutableRuns: z.array(ImmutableRunRecordSchema),
});

export const ForkBlockerIdSchema = z.enum(FORK_BLOCKERS);

export function parseAlternateTimelineFork(raw: unknown) {
  return AlternateTimelineForkSchema.parse(raw);
}

export function parseImmutableRunRecord(raw: unknown) {
  return ImmutableRunRecordSchema.parse(raw);
}
