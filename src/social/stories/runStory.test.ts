import { describe, expect, it, beforeEach, afterEach, vi } from "vitest";

import type { DecisionEntry, DecisionTimeline } from "@/islands/decisionTimeline";
import { createDefaultIslandSave } from "@/islands/save";
import {
  addHolding,
  createDefaultVoyagerLedger,
  ensureLedger,
  HARBOR_ESCAPE_TARGET,
} from "@/islands/voyagerLedger";
import { analytics } from "@/islands/analytics";

import {
  tryGenerateRunStoryFromSaveDelta,
  tryGenerateRunStoryFromTimeline,
  fillStorySlots,
  resetRunStoryStoreForTests,
  STORY_TEMPLATES,
  runStoryPlainText,
} from "@/social/stories";

describe("run story templates", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", createMockStorage());
    resetRunStoryStoreForTests();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    resetRunStoryStoreForTests();
  });

  it("defines all ten example story kinds", () => {
    const kinds = new Set(STORY_TEMPLATES.map((t) => t.kind));
    expect(kinds.has("paid_off_business_loan")).toBe(true);
    expect(kinds.has("lost_job")).toBe(true);
    expect(kinds.has("bought_first_home")).toBe(true);
    expect(kinds.has("business_failed")).toBe(true);
    expect(kinds.has("survived_unexpected_expense")).toBe(true);
    expect(kinds.has("chose_renting_over_buying")).toBe(true);
    expect(kinds.has("recovered_from_bankruptcy")).toBe(true);
    expect(kinds.has("rejected_risky_investment")).toBe(true);
    expect(kinds.has("grew_company")).toBe(true);
    expect(kinds.has("helped_character_financially")).toBe(true);
  });

  it("generates grew_company when a business asset is added", () => {
    const before = createDefaultIslandSave();
    const ledger = addHolding(ensureLedger(before.voyagerLedger), {
      id: "asset_lemonade_stand",
      name: "Lemonade Stand",
      kind: "asset",
      monthlyAmount: 12,
      icon: "🍋",
    });
    const after = { ...before, voyagerLedger: ledger };
    const card = tryGenerateRunStoryFromSaveDelta(before, after, "Sam");
    expect(card?.kind).toBe("grew_company");
    expect(card?.decisionId).toMatch(/^de_/);
    expect(card?.presentation.teaser).not.toContain("Lemonade");
  });

  it("generates lost_job when salary drops", () => {
    const before = {
      ...createDefaultIslandSave(),
      voyagerLedger: { ...ensureLedger(), salaryIncome: 40 },
    };
    const after = {
      ...before,
      voyagerLedger: { ...ensureLedger(before.voyagerLedger), salaryIncome: 20 },
    };
    const card = tryGenerateRunStoryFromSaveDelta(before, after, "Alex");
    expect(card?.kind).toBe("lost_job");
    expect(card?.event).toBe("Lost a job");
  });

  it("generates recovered_from_bankruptcy when harbor escapes", () => {
    const before = createDefaultIslandSave();
    const after = {
      ...before,
      voyagerLedger: {
        ...ensureLedger(),
        harborEscaped: true,
        positivePaydayStreak: 3,
        salaryIncome: 40,
        livingExpenses: 25,
        holdings: [
          {
            id: "claim",
            name: "Board Cashflow Claim",
            kind: "asset" as const,
            monthlyAmount: HARBOR_ESCAPE_TARGET,
            icon: "📈",
          },
        ],
      },
    };
    const card = tryGenerateRunStoryFromSaveDelta(before, after, "River");
    expect(card?.kind).toBe("recovered_from_bankruptcy");
  });

  it("generates from timeline with spoiler-safe teaser", () => {
    const timeline: DecisionTimeline = {
      id: "tl_test_board",
      startedAt: new Date().toISOString(),
      completedAt: new Date().toISOString(),
      context: {
        islandId: "harbor_haven",
        islandName: "Harbor Haven",
        minigameId: "mg_board",
        minigameName: "Living Cashflow",
      },
      success: true,
      entries: [
        makeEntry({
          chosenLabel: "Rent the loft",
          alternatives: ["Buy the loft", "Wait"],
          moneyBefore: 80,
          moneyAfter: 65,
          eventTitle: "Housing fork",
        }),
      ],
    };
    const save = createDefaultIslandSave();
    const card = tryGenerateRunStoryFromTimeline(timeline, save, "Jordan");
    expect(card?.kind).toBe("chose_renting_over_buying");
    expect(card?.presentation.headline.length).toBeGreaterThan(0);
    expect(runStoryPlainText(card!, false)).not.toContain("Rent the loft");
  });

  it("dedupes repeated generation for same run", () => {
    const before = createDefaultIslandSave();
    const after = {
      ...before,
      voyagerLedger: addHolding(ensureLedger(), {
        id: "asset_shell_booth",
        name: "Shell Craft Booth",
        kind: "asset",
        monthlyAmount: 10,
        icon: "🐚",
        purchaseCost: 40,
      }),
    };
    const first = tryGenerateRunStoryFromSaveDelta(before, after, "Sam");
    const second = tryGenerateRunStoryFromSaveDelta(before, after, "Sam");
    expect(first).toBeTruthy();
    expect(second).toBeNull();
  });

  it("records story_generated telemetry", async () => {
    const track = vi.spyOn(analytics, "track").mockResolvedValue(undefined);
    const before = createDefaultIslandSave();
    const after = {
      ...before,
      voyagerLedger: { ...ensureLedger(before.voyagerLedger), salaryIncome: 20 },
    };
    tryGenerateRunStoryFromSaveDelta(before, after, "Casey");
    expect(track).toHaveBeenCalledWith(
      "story_generated",
      expect.objectContaining({ kind: "lost_job", runId: expect.stringMatching(/^ru_/) }),
    );
    track.mockRestore();
  });
});

describe("fillStorySlots", () => {
  it("interpolates placeholders", () => {
    expect(fillStorySlots("Hello {{name}}", { name: "Sam" })).toBe("Hello Sam");
  });
});

function makeEntry(opts: {
  chosenLabel: string;
  alternatives: string[];
  moneyBefore: number;
  moneyAfter: number;
  eventTitle: string;
}): DecisionEntry {
  return {
    timestamp: new Date().toISOString(),
    context: { minigameId: "mg_test" },
    action: {
      eventTitle: opts.eventTitle,
      chosenLabel: opts.chosenLabel,
      chosenIndex: 0,
    },
    alternatives: opts.alternatives,
    stateDiff: `$${opts.moneyAfter - opts.moneyBefore}`,
    explanation: "Test",
    stateBefore: {
      money: opts.moneyBefore,
      score: 0,
      turn: 1,
      debt: 0,
      counters: {},
      flags: {},
    },
    stateAfter: {
      money: opts.moneyAfter,
      score: 0,
      turn: 1,
      debt: 0,
      counters: {},
      flags: {},
    },
    impactScore: 12,
  };
}

function createMockStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (k: string) => map.get(k) ?? null,
    key: (i: number) => [...map.keys()][i] ?? null,
    removeItem: (k: string) => {
      map.delete(k);
    },
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
  };
}
