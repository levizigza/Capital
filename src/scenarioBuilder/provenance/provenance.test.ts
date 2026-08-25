import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  createScenarioDraft,
  runScenarioPlaytest,
  runScenarioValidation,
  submitScenarioForReview,
  publishScenarioManual,
  createEditDraftFromVersion,
  createRemixDraftFromVersion,
  recordScenarioPlay,
  resolveVersionForRun,
  getPublishedVersion,
  getPlaysForVersion,
  listVersionsForCreation,
  tryMutatePublishedVersion,
  buildAncestryChain,
  formatRemixAttributionLine,
  updateScenarioDraft,
} from "@/scenarioBuilder";

vi.mock("@/scenarioBuilder/flags", () => ({
  scenarioBuilderEnabled: () => true,
}));

vi.mock("@/scenarioBuilder/telemetry", () => ({
  trackScenarioBuilderStarted: vi.fn(),
  trackScenarioBuilderStep: vi.fn(),
  trackScenarioBuilderPlaytest: vi.fn(),
  trackScenarioBuilderCompleted: vi.fn(),
}));

vi.mock("@/scenarioBuilder/workflow/workflowTelemetry", () => ({
  trackScenarioValidation: vi.fn(),
  trackScenarioSubmittedForReview: vi.fn(),
  trackScenarioPublished: vi.fn(),
  trackScenarioRejected: vi.fn(),
  trackScenarioArchived: vi.fn(),
}));

function setupStorage() {
  const store = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, value),
    removeItem: (key: string) => store.delete(key),
    clear: () => store.clear(),
  });
}

function publishReadyDraft(draftId: string, changeSummary: string) {
  runScenarioPlaytest(draftId);
  runScenarioValidation(draftId);
  submitScenarioForReview(draftId);
  return publishScenarioManual(draftId, changeSummary);
}

describe("scenario provenance and versioning", () => {
  beforeEach(() => {
    setupStorage();
  });

  it("first publish assigns creationId, versionId, and provenance fields", () => {
    const created = createScenarioDraft({
      ownerId: "cr_alice",
      ownerName: "Alice",
      templateId: "first_apartment",
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const pub = publishReadyDraft(created.draft.draftId, "First public version");
    expect(pub.ok).toBe(true);
    if (!pub.ok) return;

    const version = getPublishedVersion(pub.versionId!);
    expect(version).not.toBeNull();
    expect(version!.creatorId).toBe("cr_alice");
    expect(version!.creationId).toMatch(/^cr_scn_/);
    expect(version!.versionId).toBe(`${version!.creationId}_v1`);
    expect(version!.parentVersionId).toBeNull();
    expect(version!.remixSourceId).toBeNull();
    expect(version!.changeSummary).toBe("First public version");
    expect(version!.visibility).toBe("public");
    expect(version!.moderationStatus).toBe("approved");
    expect(version!.publishedAt).toBeTruthy();
    expect(version!.snapshot.title).toBe(created.draft.title);
  });

  it("published versions are immutable", () => {
    const created = createScenarioDraft({
      ownerId: "cr_alice",
      ownerName: "Alice",
      templateId: "first_apartment",
    });
    if (!created.ok) return;
    const pub = publishReadyDraft(created.draft.draftId, "v1");
    if (!pub.ok) return;

    const mutation = tryMutatePublishedVersion(pub.versionId!, { changeSummary: "silent rewrite" });
    expect(mutation.ok).toBe(false);
    expect(mutation.message).toMatch(/immutable/i);

    const v1 = getPublishedVersion(pub.versionId!);
    expect(v1!.changeSummary).toBe("v1");
  });

  it("editing creates a new draft; second publish increments version with parent link", () => {
    const created = createScenarioDraft({
      ownerId: "cr_alice",
      ownerName: "Alice",
      templateId: "first_apartment",
    });
    if (!created.ok) return;
    const v1Pub = publishReadyDraft(created.draft.draftId, "v1");
    if (!v1Pub.ok) return;

    const edit = createEditDraftFromVersion(v1Pub.versionId!, "cr_alice", "Alice");
    expect(edit.ok).toBe(true);
    if (!edit.ok) return;

    updateScenarioDraft(edit.data.draftId, { title: "Updated Apartment" });
    runScenarioPlaytest(edit.data.draftId);
    runScenarioValidation(edit.data.draftId);
    submitScenarioForReview(edit.data.draftId);
    const v2Pub = publishScenarioManual(edit.data.draftId, "Raised rent challenge");
    expect(v2Pub.ok).toBe(true);
    if (!v2Pub.ok) return;

    const versions = listVersionsForCreation(getPublishedVersion(v1Pub.versionId!)!.creationId);
    expect(versions).toHaveLength(2);
    expect(versions[1]!.versionNumber).toBe(2);
    expect(versions[1]!.parentVersionId).toBe(v1Pub.versionId);
    expect(versions[1]!.snapshot.title).toBe("Updated Apartment");
    expect(versions[0]!.snapshot.title).not.toBe("Updated Apartment");

    const lockedEdit = updateScenarioDraft(created.draft.draftId, { title: "Hack" });
    expect(lockedEdit.ok).toBe(false);
  });

  it("play records pin versionId; later publishes do not rewrite historical runs", () => {
    const created = createScenarioDraft({
      ownerId: "cr_alice",
      ownerName: "Alice",
      templateId: "debt_escape",
    });
    if (!created.ok) return;
    const v1Pub = publishReadyDraft(created.draft.draftId, "v1");
    if (!v1Pub.ok) return;

    const play = recordScenarioPlay({
      versionId: v1Pub.versionId!,
      playerId: "player_1",
      runId: "run_abc",
    });
    expect(play.ok).toBe(true);
    if (!play.ok) return;

    const edit = createEditDraftFromVersion(v1Pub.versionId!, "cr_alice", "Alice");
    if (!edit.ok) return;
    runScenarioPlaytest(edit.data.draftId);
    runScenarioValidation(edit.data.draftId);
    submitScenarioForReview(edit.data.draftId);
    publishScenarioManual(edit.data.draftId, "v2");

    const resolved = resolveVersionForRun("run_abc");
    expect(resolved?.versionId).toBe(v1Pub.versionId);
    expect(resolved?.snapshot.title).toBe(getPublishedVersion(v1Pub.versionId!)!.snapshot.title);

    const v1Plays = getPlaysForVersion(v1Pub.versionId!);
    expect(v1Plays).toHaveLength(1);
    expect(v1Plays[0]!.versionNumber).toBe(1);
  });

  it("remix attribution persists across remix publish and subsequent edits", () => {
    const source = createScenarioDraft({
      ownerId: "cr_alice",
      ownerName: "Alice",
      templateId: "first_job",
    });
    if (!source.ok) return;
    const sourcePub = publishReadyDraft(source.draft.draftId, "original");
    if (!sourcePub.ok) return;

    const remix = createRemixDraftFromVersion(sourcePub.versionId!, "cr_bob", "Bob");
    expect(remix.ok).toBe(true);
    if (!remix.ok) return;

    const remixPub = publishReadyDraft(remix.data.draftId, "Bob remix");
    expect(remixPub.ok).toBe(true);
    if (!remixPub.ok) return;

    const remixVersion = getPublishedVersion(remixPub.versionId!);
    expect(remixVersion!.remixSourceId).toBe(sourcePub.versionId);
    expect(remixVersion!.remixCreatorId).toBe("cr_bob");
    expect(formatRemixAttributionLine(remixVersion!)).toMatch(/Remixed from version/);

    const edit = createEditDraftFromVersion(remixPub.versionId!, "cr_bob", "Bob");
    if (!edit.ok) return;
    runScenarioPlaytest(edit.data.draftId);
    runScenarioValidation(edit.data.draftId);
    submitScenarioForReview(edit.data.draftId);
    const remixV2 = publishScenarioManual(edit.data.draftId, "Remix balance pass");
    if (!remixV2.ok) return;

    const v2 = getPublishedVersion(remixV2.versionId!);
    expect(v2!.remixSourceId).toBe(sourcePub.versionId);
    expect(v2!.remixCreatorId).toBe("cr_bob");
  });

  it("ancestry chain resolves parent versions in order", () => {
    const created = createScenarioDraft({
      ownerId: "cr_alice",
      ownerName: "Alice",
      templateId: "first_apartment",
    });
    if (!created.ok) return;
    const v1 = publishReadyDraft(created.draft.draftId, "v1");
    if (!v1.ok) return;

    let latestId = v1.versionId!;
    for (let i = 2; i <= 3; i += 1) {
      const edit = createEditDraftFromVersion(latestId, "cr_alice", "Alice");
      if (!edit.ok) break;
      runScenarioPlaytest(edit.data.draftId);
      runScenarioValidation(edit.data.draftId);
      submitScenarioForReview(edit.data.draftId);
      const pub = publishScenarioManual(edit.data.draftId, `v${i}`);
      if (!pub.ok) break;
      latestId = pub.versionId!;
    }

    const creationId = getPublishedVersion(v1.versionId!)!.creationId;
    const all = listVersionsForCreation(creationId);
    const chain = buildAncestryChain(all[all.length - 1]!.versionId, all);
    expect(chain.map((n) => n.versionNumber)).toEqual([3, 2, 1]);
  });
});
