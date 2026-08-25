import type { ScenarioDraft } from "../types";
import type { ScenarioPublishedVersion, ScenarioVersionSnapshot } from "./types";

/** Deep-freeze a draft into an immutable snapshot payload. */
export function snapshotFromDraft(draft: ScenarioDraft): ScenarioVersionSnapshot {
  return {
    templateId: draft.templateId,
    title: draft.title,
    description: draft.description,
    icon: draft.icon,
    characterName: draft.characterName,
    primitives: draft.primitives.map((p) => ({
      ...p,
      data: { ...p.data },
    })),
    parameters: {
      ...draft.parameters,
      selectedExpenses: draft.parameters.selectedExpenses.map((e) => ({ ...e })),
    },
  };
}

export function draftFromSnapshot(
  snapshot: ScenarioVersionSnapshot,
  version: ScenarioPublishedVersion,
  ownerId: string,
  ownerName: string,
  draftId: string,
): ScenarioDraft {
  const now = new Date().toISOString();
  return {
    draftId,
    ownerId,
    ownerName,
    templateId: snapshot.templateId,
    step: "review",
    title: snapshot.title,
    description: snapshot.description,
    icon: snapshot.icon,
    characterName: snapshot.characterName,
    primitives: snapshot.primitives.map((p) => ({ ...p, data: { ...p.data } })),
    parameters: {
      ...snapshot.parameters,
      selectedExpenses: snapshot.parameters.selectedExpenses.map((e) => ({ ...e })),
    },
    provenance: {
      creationId: version.creationId,
      parentVersionId: version.versionId,
      remixSourceId: version.remixSourceId,
      remixCreatorId: version.remixCreatorId,
      editingFromVersionId: version.versionId,
    },
    publication: {
      status: "DRAFT",
      validationFailures: [],
      validationPassed: [],
      completedTestRuns: 0,
    },
    createdAt: now,
    updatedAt: now,
  };
}

/** Published versions are immutable — reject in-place mutation. */
export function assertVersionImmutable(
  version: ScenarioPublishedVersion,
  mutation: string,
): void {
  Object.freeze(version);
  Object.freeze(version.snapshot);
  Object.freeze(version.snapshot.primitives);
  Object.freeze(version.snapshot.parameters);
  if (mutation !== "read") {
    throw new Error(
      `Published version ${version.versionId} is immutable — ${mutation} requires a new draft.`,
    );
  }
}

export function versionsEqual(a: ScenarioPublishedVersion, b: ScenarioPublishedVersion): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}
