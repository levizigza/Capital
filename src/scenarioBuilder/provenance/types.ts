/**
 * Provenance + immutable versioning for published creator scenarios.
 */

import type { ScenarioTemplateId, ScenarioPrimitive } from "../types";
import type { ScenarioParameters } from "../parameters";

export const VISIBILITY_OPTIONS = ["public", "unlisted", "private"] as const;
export type ScenarioVisibility = (typeof VISIBILITY_OPTIONS)[number];

export const MODERATION_STATUSES = ["pending", "approved", "rejected"] as const;
export type ModerationStatus = (typeof MODERATION_STATUSES)[number];

/** Frozen payload — published versions are append-only and never mutated. */
export type ScenarioVersionSnapshot = {
  templateId: ScenarioTemplateId;
  title: string;
  description: string;
  icon: string;
  characterName: string;
  primitives: ScenarioPrimitive[];
  parameters: ScenarioParameters;
};

/** Immutable published scenario version with full provenance. */
export type ScenarioPublishedVersion = {
  creatorId: string;
  creationId: string;
  versionId: string;
  parentVersionId: string | null;
  remixSourceId: string | null;
  remixCreatorId: string | null;
  createdAt: string;
  publishedAt: string;
  changeSummary: string;
  visibility: ScenarioVisibility;
  moderationStatus: ModerationStatus;
  /** Frozen content — historical runs always resolve this snapshot. */
  snapshot: ScenarioVersionSnapshot;
  /** Source draft that produced this version (audit only). */
  sourceDraftId: string;
  versionNumber: number;
};

export type { DraftProvenance } from "../types";

/** Play record pins the exact version played — never updated on scenario publish. */
export type ScenarioPlayRecord = {
  playId: string;
  versionId: string;
  creationId: string;
  playerId: string;
  playedAt: string;
  runId?: string;
  scenarioTitle: string;
  versionNumber: number;
};

export type ScenarioVersionStoreV1 = {
  schemaVersion: 1;
  updatedAt: string;
  versions: ScenarioPublishedVersion[];
};

export type ScenarioPlayStoreV1 = {
  schemaVersion: 1;
  updatedAt: string;
  plays: ScenarioPlayRecord[];
};

export const SCENARIO_VERSION_STORE_KEY = "capital_scenario_versions_v1";
export const SCENARIO_PLAY_STORE_KEY = "capital_scenario_plays_v1";
export const VERSION_STORE_SCHEMA_VERSION = 1 as const;
export const PLAY_STORE_SCHEMA_VERSION = 1 as const;

export type PublishVersionInput = {
  draftId: string;
  changeSummary: string;
  visibility?: ScenarioVisibility;
  moderationStatus?: ModerationStatus;
};

export type PublishVersionResult =
  | { ok: true; version: ScenarioPublishedVersion; draftId: string }
  | {
      ok: false;
      code: "not_found" | "locked" | "invalid" | "ancestry";
      message: string;
    };

export type ProvenanceOperationResult<T> =
  | { ok: true; data: T }
  | { ok: false; code: string; message: string };
