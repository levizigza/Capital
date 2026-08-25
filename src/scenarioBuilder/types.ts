/**
 * Capital Scenario Builder — composable economic scenarios from reusable primitives.
 * Guided creation first; blank canvas unlocks after one guided build.
 */

import type { ScenarioParameters } from "./parameters";
import type { ScenarioPublicationState } from "./workflow/types";
import type { VibeLevel } from "@/islands/studio/levelSchema";

/** Reusable scenario primitives — architecture supports future depth. */
export const PRIMITIVE_KINDS = [
  "character",
  "income",
  "expense",
  "asset",
  "liability",
  "need",
  "goal",
  "relationship",
  "job",
  "business",
  "market",
  "contract",
  "institution",
  "economic_event",
  "probability",
  "time",
  "decision",
  "consequence",
] as const;

export type PrimitiveKind = (typeof PRIMITIVE_KINDS)[number];

/** Bounded primitive payload — no scripts or arbitrary code. */
export type PrimitiveData = Record<string, string | number | boolean>;

export type ScenarioPrimitive = {
  id: string;
  kind: PrimitiveKind;
  label: string;
  data: PrimitiveData;
};

export const SCENARIO_TEMPLATE_IDS = [
  "first_apartment",
  "starting_business",
  "family_emergency",
  "first_job",
  "debt_escape",
  "home_purchase",
  "career_change",
  "economic_recession",
  "blank_canvas",
] as const;

export type ScenarioTemplateId = (typeof SCENARIO_TEMPLATE_IDS)[number];

export const GUIDED_TEMPLATE_IDS = SCENARIO_TEMPLATE_IDS.filter(
  (id) => id !== "blank_canvas",
) as Exclude<ScenarioTemplateId, "blank_canvas">[];

export type GuidedTemplateId = (typeof GUIDED_TEMPLATE_IDS)[number];

export const WIZARD_STEPS = [
  "template",
  "character",
  "economics",
  "expenses",
  "review",
  "playtest",
] as const;

export type WizardStep = (typeof WIZARD_STEPS)[number];

export type ScenarioTemplate = {
  id: ScenarioTemplateId;
  title: string;
  tagline: string;
  icon: string;
  storyHook: string;
  estimatedMinutes: number;
  /** Pre-populated primitives for this economic story */
  primitives: ScenarioPrimitive[];
  /** Default bounded scenario parameters */
  defaultParameters: ScenarioParameters;
};

/** Draft lineage hints — immutable published versions stored separately. */
export type DraftProvenance = {
  creationId?: string;
  parentVersionId?: string | null;
  remixSourceId?: string | null;
  remixCreatorId?: string | null;
  editingFromVersionId?: string;
  publishedVersionId?: string;
  locked?: boolean;
};

export type ScenarioDraft = {
  draftId: string;
  ownerId: string;
  ownerName: string;
  templateId: ScenarioTemplateId;
  step: WizardStep;
  title: string;
  description: string;
  icon: string;
  characterName: string;
  primitives: ScenarioPrimitive[];
  parameters: ScenarioParameters;
  /** True when user finished playtest from a guided template */
  guidedComplete?: boolean;
  /** Creator validation / publish workflow state */
  publication?: ScenarioPublicationState;
  /** Version lineage while drafting — published snapshots live in provenance store. */
  provenance?: DraftProvenance;
  createdAt: string;
  updatedAt: string;
};

export type ScenarioBuilderStoreV1 = {
  schemaVersion: 1;
  updatedAt: string;
  drafts: ScenarioDraft[];
  hasCompletedGuidedBuild: boolean;
};

export const SCENARIO_BUILDER_STORE_KEY = "capital_scenario_builder_v1";
export const SCENARIO_BUILDER_SCHEMA_VERSION = 1 as const;

export type ScenarioValidationIssue = {
  field: keyof ScenarioParameters | "simulation" | "general" | "title" | "primitives";
  message: string;
};

export type ScenarioValidationResult =
  | { ok: true; draft: ScenarioDraft; level: VibeLevel }
  | { ok: false; issues: ScenarioValidationIssue[] };

export type ScenarioBuilderOperationResult =
  | { ok: true; draft: ScenarioDraft }
  | { ok: false; code: "disabled" | "invalid" | "locked"; message: string; issues?: ScenarioValidationIssue[] };

export type PlaytestResult =
  | {
      ok: true;
      level: VibeLevel;
      draft: ScenarioDraft;
      monthlyNet: number;
      monthlyOut: number;
    }
  | { ok: false; issues: ScenarioValidationIssue[] };
