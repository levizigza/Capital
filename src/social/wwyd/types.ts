/**
 * What Would You Do? — async decision challenge from completed Capital runs.
 * Turns disagreement into gameplay, not argument. No universal "correct" framing.
 */

export type WwydOption = {
  id: string;
  label: string;
};

export type WwydKnownInformation = {
  /** Where/when the decision happened — no outcome spoilers */
  contextLine: string;
  /** Player-visible state at decision time */
  stateLines: string[];
  /** Optional neutral framing */
  note?: string;
};

export type WwydStateTransition = {
  money?: { before: number; after: number };
  debt?: { before: number; after: number };
  score?: { before: number; after: number };
};

/** Comparison data — only facts the game recorded; no invented alt outcomes. */
export type WwydComparison = {
  originalPathSummary: string;
  stateTransition?: WwydStateTransition;
  reasoningLines: string[];
  alternatePathsNote: string;
  divergenceNote?: string;
};

export type WwydChallenge = {
  id: string;
  runId: string;
  decisionId: string;
  timelineId: string;
  entryTimestamp: string;
  entryIndex: number;
  situation: string;
  options: WwydOption[];
  knownInformation: WwydKnownInformation;
  /** Hidden until reveal — matches one option id */
  originalOptionId: string;
  originalChoiceLabel: string;
  comparison: WwydComparison;
  createdAt: string;
  openedAt?: string;
  answeredAt?: string;
  responderOptionId?: string;
  revealedAt?: string;
};

export type WwydStoreV1 = {
  schemaVersion: 1;
  updatedAt: string;
  challenges: WwydChallenge[];
  /** decisionId dedupe keys */
  createdKeys: string[];
};

export const WWYD_STORE_KEY = "capital_wwyd_challenges_v1";
export const WWYD_STORE_SCHEMA_VERSION = 1 as const;
export const MAX_WWYD_CHALLENGES = 40;

export type WwydAnswerResult =
  | {
      ok: true;
      challenge: WwydChallenge;
      matched: boolean;
    }
  | {
      ok: false;
      code: "not_found" | "already_answered" | "invalid_option";
      message: string;
    };
