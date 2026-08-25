import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  createScenarioDraft,
  getGuidedTemplates,
  getScenarioTemplate,
  hasCompletedGuidedBuild,
  runScenarioPlaytest,
  canUseBlankCanvas,
  validateScenarioDraft,
  validatePrimitiveData,
  createPrimitive,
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

describe("scenario builder templates", () => {
  it("ships eight guided templates plus blank canvas", () => {
    expect(getGuidedTemplates()).toHaveLength(8);
    expect(getScenarioTemplate("first_apartment")?.title).toBe("First Apartment");
    expect(getScenarioTemplate("economic_recession")?.defaultParameters.economicEnvironment).toBe(
      "recession",
    );
  });

  it("each guided template has reusable primitives", () => {
    for (const t of getGuidedTemplates()) {
      expect(t.primitives.length).toBeGreaterThanOrEqual(5);
      expect(t.primitives.some((p) => p.kind === "character")).toBe(true);
      expect(t.primitives.some((p) => p.kind === "goal")).toBe(true);
    }
  });
});

describe("scenario builder primitives", () => {
  it("rejects unknown primitive data keys", () => {
    const bad = createPrimitive("income", "Bad", { amount: 10, script: "alert(1)" } as never);
    expect(validatePrimitiveData(bad).ok).toBe(false);
  });
});

describe("scenario builder service", () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value);
      },
      removeItem: (key: string) => {
        store.delete(key);
      },
      clear: () => store.clear(),
    });
  });

  it("creates a guided draft from template", () => {
    const result = createScenarioDraft({
      ownerId: "cr_test",
      ownerName: "Tester",
      templateId: "first_job",
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.draft.templateId).toBe("first_job");
    expect(result.draft.parameters.salary).toBe(32);
    expect(result.draft.primitives.length).toBeGreaterThan(0);
  });

  it("locks blank canvas until guided playtest completes", () => {
    expect(canUseBlankCanvas()).toBe(false);
    const guided = createScenarioDraft({
      ownerId: "cr_test",
      ownerName: "Tester",
      templateId: "debt_escape",
    });
    expect(guided.ok).toBe(true);
    if (!guided.ok) return;

    const play = runScenarioPlaytest(guided.draft.draftId);
    expect(play.ok).toBe(true);
    expect(hasCompletedGuidedBuild()).toBe(true);
    expect(canUseBlankCanvas()).toBe(true);

    const blank = createScenarioDraft({
      ownerId: "cr_test",
      ownerName: "Tester",
      templateId: "blank_canvas",
    });
    expect(blank.ok).toBe(true);
  });

  it("validates impossible economics", () => {
    const result = createScenarioDraft({
      ownerId: "cr_test",
      ownerName: "Tester",
      templateId: "first_apartment",
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const broken = {
      ...result.draft,
      parameters: {
        ...result.draft.parameters,
        salary: 15,
        housingCost: 100,
        selectedExpenses: [{ label: "Rent", amount: 50, bucket: "needs" as const }],
      },
    };
    const validation = validateScenarioDraft(broken);
    expect(validation.ok).toBe(false);
  });

  it("playtest compiles a playable budget-split level", () => {
    const result = createScenarioDraft({
      ownerId: "cr_test",
      ownerName: "Tester",
      templateId: "family_emergency",
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const play = runScenarioPlaytest(result.draft.draftId);
    expect(play.ok).toBe(true);
    if (!play.ok) return;
    expect(play.level.template).toBe("budget-split");
    expect(play.level.expenses?.length).toBeGreaterThan(0);
    expect(play.level.tags).toContain("scenario-builder");
  });
});
