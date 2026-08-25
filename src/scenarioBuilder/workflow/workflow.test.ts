import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  createScenarioDraft,
  runScenarioPlaytest,
  runScenarioValidation,
  submitScenarioForReview,
  publishScenarioManual,
  allPublishGatesPassed,
  PUBLISH_GATE_CHECKS,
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

describe("creator validation workflow", () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
      removeItem: (key: string) => store.delete(key),
      clear: () => store.clear(),
    });
  });

  it("starts in DRAFT with no passed gates", () => {
    const created = createScenarioDraft({
      ownerId: "cr_test",
      ownerName: "Tester",
      templateId: "first_job",
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    expect(created.draft.publication?.status).toBe("DRAFT");
    expect(created.draft.publication?.completedTestRuns).toBe(0);
  });

  it("records human-readable failures when playtest is missing", () => {
    const created = createScenarioDraft({
      ownerId: "cr_test",
      ownerName: "Tester",
      templateId: "debt_escape",
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const validation = runScenarioValidation(created.draft.draftId);
    expect(validation.ok).toBe(true);
    if (!validation.ok) return;

    expect(validation.publication.status).toBe("PLAYTEST_REQUIRED");
    expect(validation.publication.validationFailures.some((f) => f.checkId === "playtest_completed")).toBe(
      true,
    );
    expect(validation.publication.validationFailures[0]?.message).toMatch(/playtest/i);
  });

  it("blocks submit for review until all gates pass", () => {
    const created = createScenarioDraft({
      ownerId: "cr_test",
      ownerName: "Tester",
      templateId: "first_apartment",
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const submit = submitScenarioForReview(created.draft.draftId);
    expect(submit.ok).toBe(false);
    if (submit.ok) return;
    expect(submit.code).toBe("gates_failed");
  });

  it("allows submit after playtest and validation, but publish stays manual", () => {
    const created = createScenarioDraft({
      ownerId: "cr_test",
      ownerName: "Tester",
      templateId: "first_apartment",
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const play = runScenarioPlaytest(created.draft.draftId);
    expect(play.ok).toBe(true);

    const validation = runScenarioValidation(created.draft.draftId);
    expect(validation.ok).toBe(true);
    if (!validation.ok) return;
    expect(allPublishGatesPassed(validation.publication.validationPassed)).toBe(true);
    expect(validation.publication.validationFailures).toHaveLength(0);

    const submit = submitScenarioForReview(created.draft.draftId);
    expect(submit.ok).toBe(true);
    if (!submit.ok) return;
    expect(submit.publication.status).toBe("READY_FOR_REVIEW");

    const earlyPublish = publishScenarioManual(created.draft.draftId);
    expect(earlyPublish.ok).toBe(true);
    if (!earlyPublish.ok) return;
    expect(earlyPublish.publication.status).toBe("PUBLISHED");
  });

  it("requires READY_FOR_REVIEW before manual publish", () => {
    const created = createScenarioDraft({
      ownerId: "cr_test",
      ownerName: "Tester",
      templateId: "first_job",
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    runScenarioPlaytest(created.draft.draftId);
    runScenarioValidation(created.draft.draftId);

    const publish = publishScenarioManual(created.draft.draftId);
    expect(publish.ok).toBe(false);
    if (publish.ok) return;
    expect(publish.message).toMatch(/not automatic/i);
  });

  it("ships all seven publish gates", () => {
    expect(PUBLISH_GATE_CHECKS).toHaveLength(7);
  });
});
