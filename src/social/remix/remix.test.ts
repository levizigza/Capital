import { describe, expect, it, beforeEach, afterEach, vi } from "vitest";

import type { VibeLevel } from "@/islands/studio/levelSchema";
import { createStarterLevel } from "@/islands/studio/levelSchema";
import { analytics } from "@/islands/analytics";
import { resetSocialObjectStoreForTests } from "@/social/store";

import {
  DEFAULT_REMIX_PARAMETERS,
  formatRemixAttribution,
  markScenarioApproved,
  remixScenario,
  modifyScenario,
  resetRemixStoreForTests,
  validateRemixParameters,
  buildRemixSourceFromLevel,
} from "@/social/remix";

vi.mock("@/social/remix/flags", () => ({
  remixModeEnabled: () => true,
}));

describe("remix parameter validation", () => {
  it("rejects housing cost above salary", () => {
    const result = validateRemixParameters({
      ...DEFAULT_REMIX_PARAMETERS,
      salary: 30,
      housingCost: 40,
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.issues.some((i) => i.field === "housingCost")).toBe(true);
    }
  });

  it("rejects unknown scripting keys", () => {
    const result = validateRemixParameters({
      ...DEFAULT_REMIX_PARAMETERS,
      evilScript: "alert(1)",
    } as unknown as typeof DEFAULT_REMIX_PARAMETERS);
    expect(result.ok).toBe(false);
  });

  it("accepts balanced parameters", () => {
    const result = validateRemixParameters(DEFAULT_REMIX_PARAMETERS);
    expect(result.ok).toBe(true);
  });
});

describe("remix attribution", () => {
  it("formats required attribution line", () => {
    expect(
      formatRemixAttribution({
        originalScenarioTitle: "Harbor Budget Basics",
        originalCreatorName: "Capital Studio",
      }),
    ).toBe("Remixed from Harbor Budget Basics by Capital Studio.");
  });
});

describe("remix operations", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", createMockStorage());
    resetRemixStoreForTests();
    resetSocialObjectStoreForTests();
    vi.spyOn(analytics, "track").mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    resetRemixStoreForTests();
    resetSocialObjectStoreForTests();
  });

  it("remixes an approved scenario with lineage metadata", () => {
    const level = sampleLevel("approved_original");
    markScenarioApproved(level.id);

    const result = remixScenario({
      ownerId: "cr_remixer",
      ownerName: "Remixer",
      source: buildRemixSourceFromLevel(level, level.author, true),
      parameterPatch: { salary: 55 },
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.record.lineage.originalScenarioId).toBe(level.id);
    expect(result.record.lineage.originalCreatorId).toBe(level.author);
    expect(result.record.lineage.remixDepth).toBe(1);
    expect(result.record.lineage.version).toBe(1);
    expect(result.record.lineage.changedParameters.salary).toBe(55);
    expect(result.record.lineage.creatorTier).toBe("remix");
    expect(result.level.description).toContain("Remixed from");
  });

  it("modifies owner scenario and bumps version", () => {
    const level = sampleLevel("Owner");
    markScenarioApproved(level.id);

    const source = buildRemixSourceFromLevel(level, "cr_owner", true);
    modifyScenario({
      ownerId: "cr_owner",
      ownerName: "Owner",
      source,
      parameterPatch: { debt: 40 },
    });

    const second = modifyScenario({
      ownerId: "cr_owner",
      ownerName: "Owner",
      source,
      parameterPatch: { debt: 60 },
    });

    expect(second.ok).toBe(true);
    if (second.ok) {
      expect(second.record.lineage.version).toBe(3);
      expect(second.record.lineage.creatorTier).toBe("modify");
    }
  });

  it("blocks remix of unapproved scenarios", () => {
    const level = sampleLevel("private_level");
    const result = remixScenario({
      ownerId: "cr_remixer",
      ownerName: "Remixer",
      source: buildRemixSourceFromLevel(level, "cr_remixer", false),
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe("not_approved");
  });
});

function sampleLevel(author: string): VibeLevel {
  const level = createStarterLevel("budget-split", author);
  return { ...level, id: `level_${author}` };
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
