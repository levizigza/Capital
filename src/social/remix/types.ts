/**
 * Capital Remix Mode — creator ladder (MODIFY / REMIX only in this iteration).
 * Constrained parameter remixes; no arbitrary scripting.
 */

import type { EconomyPhase } from "@/islands/economy";

export const CREATOR_LADDER = [
  "modify",
  "remix",
  "compose",
  "program",
  "professional",
] as const;

export type CreatorLadderTier = (typeof CREATOR_LADDER)[number];

/** Tiers enabled in this iteration. */
export const ENABLED_CREATOR_TIERS = ["modify", "remix"] as const;
export type EnabledCreatorTier = (typeof ENABLED_CREATOR_TIERS)[number];

export const CHARACTER_GOALS = [
  "build_emergency_fund",
  "pay_off_debt",
  "save_for_home",
  "grow_side_income",
  "support_dependents",
  "learn_budgeting",
] as const;

export type CharacterGoal = (typeof CHARACTER_GOALS)[number];

export type RemixExpense = {
  label: string;
  amount: number;
  bucket: "needs" | "wants" | "savings";
};

/** Full validated remix parameter set — bounded, no scripts. */
export type RemixParameters = {
  salary: number;
  housingCost: number;
  interestRate: number;
  startingCash: number;
  debt: number;
  dependents: number;
  economicEnvironment: EconomyPhase;
  eventProbabilityScale: number;
  characterGoal: CharacterGoal;
  selectedExpenses: RemixExpense[];
  scenarioDifficulty: "easy" | "normal" | "hard";
};

/** Patch of changed fields only — stored on every remix/modify. */
export type ChangedParameters = Partial<RemixParameters>;

/** Required lineage on every remix/modify record. */
export type RemixLineage = {
  originalScenarioId: string;
  originalCreatorId: string;
  originalCreatorName: string;
  originalScenarioTitle: string;
  remixDepth: number;
  version: number;
  changedParameters: ChangedParameters;
  creatorTier: EnabledCreatorTier;
};

export type RemixScenarioRecord = {
  scenarioId: string;
  ownerId: string;
  ownerName: string;
  title: string;
  lineage: RemixLineage;
  parameters: RemixParameters;
  /** Linked playable level id (VibeLevel) */
  levelId: string;
  socialScenarioId?: string;
  approved: boolean;
  createdAt: string;
  updatedAt: string;
};

export type RemixStoreV1 = {
  schemaVersion: 1;
  updatedAt: string;
  records: RemixScenarioRecord[];
  approvedOriginalIds: string[];
};

export const REMIX_STORE_KEY = "capital_remix_scenarios_v1";
export const REMIX_STORE_SCHEMA_VERSION = 1 as const;

export type RemixValidationIssue = {
  field: keyof RemixParameters | "simulation" | "general";
  message: string;
};

export type RemixValidationResult =
  | { ok: true; parameters: RemixParameters }
  | { ok: false; issues: RemixValidationIssue[] };

import type { VibeLevel } from "@/islands/studio/levelSchema";

export type RemixOperationResult =
  | { ok: true; record: RemixScenarioRecord; level: VibeLevel }
  | { ok: false; code: "not_approved" | "not_owner" | "invalid" | "disabled"; message: string; issues?: RemixValidationIssue[] };
