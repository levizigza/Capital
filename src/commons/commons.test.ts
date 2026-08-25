import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  createScenarioDraft,
  publishScenarioManual,
  runScenarioPlaytest,
  runScenarioValidation,
  submitScenarioForReview,
} from "@/scenarioBuilder";
import {
  DISCOVERY_COLLECTIONS,
  DISCOVERY_COLLECTION_IDS,
  COMMONS_ENGAGEMENT_EVENTS,
  buildEngagementSignals,
  getDiscoveryCollection,
  rankCollection,
  recordCommonsEngagement,
  validateStrategyMix,
  RANKING_STRATEGIES,
} from "@/commons";
import { getRankingStrategy } from "@/commons/ranking/strategies";
import { listCommonsTelemetry } from "@/commons/signals";
import { COMMONS_TELEMETRY_STORE_KEY } from "@/commons/types";

vi.mock("@/scenarioBuilder/flags", () => ({
  scenarioBuilderEnabled: () => true,
}));

vi.mock("@/commons/flags", () => ({
  capitalCommonsEnabled: () => true,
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

vi.mock("@/islands/analytics", () => ({
  analytics: {
    track: vi.fn().mockResolvedValue(undefined),
  },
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

function publishPublicDraft(templateId: "first_apartment" | "debt_escape" = "first_apartment") {
  const created = createScenarioDraft({
    ownerId: "cr_test",
    ownerName: "Test",
    templateId,
  });
  expect(created.ok).toBe(true);
  if (!created.ok) throw new Error("draft failed");

  runScenarioPlaytest(created.draft.draftId);
  runScenarioValidation(created.draft.draftId);
  submitScenarioForReview(created.draft.draftId);
  const pub = publishScenarioManual(created.draft.draftId, "Public test version");
  expect(pub.ok).toBe(true);
  if (!pub.ok) throw new Error("publish failed");
  return pub.versionId!;
}

describe("Capital Commons discovery", () => {
  beforeEach(() => {
    setupStorage();
  });

  it("defines ten modular collections with transparent strategy mixes", () => {
    expect(DISCOVERY_COLLECTION_IDS).toHaveLength(10);
    expect(DISCOVERY_COLLECTIONS.map((c) => c.id)).toEqual([...DISCOVERY_COLLECTION_IDS]);
  });

  it("tracks all required engagement events", () => {
    expect(COMMONS_ENGAGEMENT_EVENTS).toEqual([
      "impression",
      "open",
      "play_start",
      "play_complete",
      "replay",
      "remix",
      "save",
      "share",
      "reaction",
    ]);
  });

  it("rejects raw popularity as the only ranking signal", () => {
    const popularityOnly = [{ strategy: RANKING_STRATEGIES.weekly_velocity!, weight: 1 }];
    const result = validateStrategyMix(popularityOnly);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.message).toMatch(/cannot be the only ranking signal/i);
  });

  it("rejects collections where raw popularity exceeds 60%", () => {
    const tooMuchPopularity = [
      { strategy: RANKING_STRATEGIES.weekly_velocity!, weight: 0.7 },
      { strategy: RANKING_STRATEGIES.recency!, weight: 0.3 },
    ];
    const result = validateStrategyMix(tooMuchPopularity);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.message).toMatch(/cannot exceed 60%/i);
  });

  it("validates every shipped collection blocks popularity-only configs", () => {
    for (const collection of DISCOVERY_COLLECTIONS) {
      const strategies = collection.strategies
        .map((s) => {
          const strategy = getRankingStrategy(s.strategyId);
          return strategy ? { strategy, weight: s.weight } : null;
        })
        .filter(Boolean) as { strategy: NonNullable<ReturnType<typeof getRankingStrategy>>; weight: number }[];

      const check = validateStrategyMix(strategies);
      expect(check.ok, `${collection.id}: ${!check.ok ? check.message : "ok"}`).toBe(true);
    }
  });

  it("ranks published scenarios in the New collection", () => {
    const versionId = publishPublicDraft();
    const result = rankCollection("new");
    expect(result.items.some((i) => i.versionId === versionId)).toBe(true);
    expect(result.rankingSummary).toMatch(/recency/i);
    expect(result.items[0]?.explanations.length).toBeGreaterThan(0);
  });

  it("aggregates telemetry into transparent engagement signals", async () => {
    const versionId = publishPublicDraft();
    const creationId = versionId.replace(/_v\d+$/, "");

    recordCommonsEngagement({
      event: "impression",
      versionId,
      creationId,
      playerId: "pl_test",
      collectionId: "new",
    });
    recordCommonsEngagement({ event: "play_start", versionId, creationId, playerId: "pl_test" });
    recordCommonsEngagement({ event: "play_complete", versionId, creationId, playerId: "pl_test" });
    recordCommonsEngagement({ event: "share", versionId, creationId, playerId: "pl_test" });

    const signals = buildEngagementSignals(versionId, creationId, new Date().toISOString());
    expect(signals.impressions).toBe(1);
    expect(signals.playStarts).toBe(1);
    expect(signals.playCompletes).toBe(1);
    expect(signals.shares).toBe(1);
    expect(signals.completionRate).toBe(1);
  });

  it("persists telemetry in the commons store", () => {
    recordCommonsEngagement({
      event: "open",
      versionId: "cr_scn_demo_v1",
      creationId: "cr_scn_demo",
      collectionId: "staff_picks",
    });

    const raw = localStorage.getItem(COMMONS_TELEMETRY_STORE_KEY);
    expect(raw).toBeTruthy();
    const parsed = JSON.parse(raw!);
    expect(parsed.schemaVersion).toBe(1);
    expect(parsed.events[0]?.event).toBe("open");
  });

  it("returns ranked items via getDiscoveryCollection", () => {
    publishPublicDraft("debt_escape");
    const educational = getDiscoveryCollection("educational_picks");
    expect(educational.collection.id).toBe("educational_picks");
    expect(educational.items.length).toBeGreaterThan(0);
  });
});
