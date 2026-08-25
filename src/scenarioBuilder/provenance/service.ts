import { getScenarioDraft, upsertScenarioDraft } from "../store";
import { createInitialPublicationState } from "../workflow/types";
import {
  inheritRemixProvenance,
  validateAncestry,
  formatRemixAttributionLine,
  formatVersionLabel,
  buildAncestryChain,
} from "./ancestry";
import { newCreationId, newEditDraftId, newPlayId, newVersionId } from "./ids";
import {
  appendPlayRecord,
  appendPublishedVersion,
  getLatestPublishedVersion,
  getPlayRecord,
  getPublishedVersion,
  getPlaysForVersion,
  listVersionsForCreation,
  resolvePlayByRunId,
  tryMutatePublishedVersion,
} from "./store";
import { draftFromSnapshot, snapshotFromDraft } from "./snapshot";
import type {
  PublishVersionInput,
  PublishVersionResult,
  ProvenanceOperationResult,
  ScenarioPlayRecord,
  ScenarioPublishedVersion,
  ScenarioVisibility,
} from "./types";

export function publishScenarioVersion(input: PublishVersionInput): PublishVersionResult {
  const draft = getScenarioDraft(input.draftId);
  if (!draft) {
    return { ok: false, code: "not_found", message: "Draft not found." };
  }
  if (draft.provenance?.locked) {
    return { ok: false, code: "locked", message: "This draft is locked — create a new draft to edit." };
  }

  const parentVersionId = draft.provenance?.parentVersionId ?? draft.provenance?.editingFromVersionId ?? null;
  let parentVersion: ScenarioPublishedVersion | null = null;
  if (parentVersionId) {
    parentVersion = getPublishedVersion(parentVersionId);
    if (!parentVersion) {
      return { ok: false, code: "ancestry", message: `Parent version ${parentVersionId} not found.` };
    }
  }

  const creationId = draft.provenance?.creationId ?? parentVersion?.creationId ?? newCreationId();
  const existingVersions = listVersionsForCreation(creationId);
  const versionNumber = existingVersions.length + 1;
  const versionId = newVersionId(creationId, versionNumber);
  const now = new Date().toISOString();

  const remix = inheritRemixProvenance({
    parentVersion,
    draftRemixSourceId: draft.provenance?.remixSourceId,
    draftRemixCreatorId: draft.provenance?.remixCreatorId,
  });

  const version: ScenarioPublishedVersion = {
    creatorId: draft.ownerId,
    creationId,
    versionId,
    parentVersionId: versionNumber === 1 ? null : parentVersion?.versionId ?? parentVersionId,
    remixSourceId: remix.remixSourceId,
    remixCreatorId: remix.remixCreatorId,
    createdAt: now,
    publishedAt: now,
    changeSummary: input.changeSummary.trim() || (versionNumber === 1 ? "Initial publish" : "Updated scenario"),
    visibility: input.visibility ?? "public",
    moderationStatus: input.moderationStatus ?? "approved",
    snapshot: snapshotFromDraft(draft),
    sourceDraftId: draft.draftId,
    versionNumber,
  };

  const ancestryCheck = validateAncestry(version, [...existingVersions, version]);
  if (!ancestryCheck.ok) {
    return { ok: false, code: "ancestry", message: ancestryCheck.message };
  }

  appendPublishedVersion(version);

  upsertScenarioDraft({
    ...draft,
    provenance: {
      ...draft.provenance,
      creationId,
      publishedVersionId: versionId,
      locked: true,
      parentVersionId: version.parentVersionId,
      remixSourceId: version.remixSourceId,
      remixCreatorId: version.remixCreatorId,
    },
    publication: {
      ...(draft.publication ?? createInitialPublicationState()),
      status: "PUBLISHED",
      publishedAt: now,
    },
  });

  return { ok: true, version, draftId: draft.draftId };
}

/** Editing a published scenario always creates a new draft — never mutates the version. */
export function createEditDraftFromVersion(
  versionId: string,
  ownerId: string,
  ownerName: string,
): ProvenanceOperationResult<{ draftId: string; draft: ReturnType<typeof getScenarioDraft> }> {
  const version = getPublishedVersion(versionId);
  if (!version) {
    return { ok: false, code: "not_found", message: "Published version not found." };
  }
  if (version.creatorId !== ownerId) {
    return { ok: false, code: "forbidden", message: "Only the creator can edit this scenario." };
  }

  const draftId = newEditDraftId();
  const draft = draftFromSnapshot(version.snapshot, version, ownerId, ownerName, draftId);
  upsertScenarioDraft(draft);

  return { ok: true, data: { draftId, draft: getScenarioDraft(draftId)! } };
}

/** Remix fork — new creationId with attribution to source version. */
export function createRemixDraftFromVersion(
  sourceVersionId: string,
  remixCreatorId: string,
  remixCreatorName: string,
): ProvenanceOperationResult<{ draftId: string }> {
  const source = getPublishedVersion(sourceVersionId);
  if (!source) {
    return { ok: false, code: "not_found", message: "Remix source version not found." };
  }

  const draftId = newEditDraftId();
  const now = new Date().toISOString();
  const draft = draftFromSnapshot(source.snapshot, source, remixCreatorId, remixCreatorName, draftId);
  draft.title = `${draft.title} (Remix)`;
  draft.provenance = {
    creationId: newCreationId(),
    parentVersionId: null,
    remixSourceId: source.versionId,
    remixCreatorId,
    editingFromVersionId: undefined,
  };
  draft.createdAt = now;
  draft.updatedAt = now;
  upsertScenarioDraft(draft);

  return { ok: true, data: { draftId } };
}

export function recordScenarioPlay(opts: {
  versionId: string;
  playerId: string;
  runId?: string;
}): ProvenanceOperationResult<ScenarioPlayRecord> {
  const version = getPublishedVersion(opts.versionId);
  if (!version) {
    return { ok: false, code: "not_found", message: "Cannot record play — version not found." };
  }

  const record: ScenarioPlayRecord = {
    playId: newPlayId(),
    versionId: version.versionId,
    creationId: version.creationId,
    playerId: opts.playerId,
    playedAt: new Date().toISOString(),
    runId: opts.runId,
    scenarioTitle: version.snapshot.title,
    versionNumber: version.versionNumber,
  };

  appendPlayRecord(record);
  return { ok: true, data: record };
}

export function resolveVersionForRun(runId: string): ScenarioPublishedVersion | null {
  const play = resolvePlayByRunId(runId);
  if (!play) return null;
  return getPublishedVersion(play.versionId);
}

export function getPlayedVersionLabel(playId: string): string | null {
  const play = getPlayRecord(playId);
  if (!play) return null;
  return `${play.scenarioTitle} · v${play.versionNumber} (${play.versionId})`;
}

export function isDraftEditable(draftId: string): boolean {
  const draft = getScenarioDraft(draftId);
  if (!draft) return false;
  return !draft.provenance?.locked;
}

export {
  getPublishedVersion,
  getLatestPublishedVersion,
  listVersionsForCreation,
  getPlaysForVersion,
  getPlayRecord,
  resolvePlayByRunId,
  tryMutatePublishedVersion,
  formatRemixAttributionLine,
  formatVersionLabel,
  buildAncestryChain,
};
