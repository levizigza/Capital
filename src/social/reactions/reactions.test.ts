import { describe, expect, it, beforeEach, afterEach, vi } from "vitest";

import { analytics } from "@/islands/analytics";
import { resetSocialObjectStoreForTests } from "@/social/store";

import {
  REACTION_VOCABULARY,
  getActiveReactionVocabulary,
  buildReactionView,
  setContextualReaction,
  removeContextualReaction,
  reactionTargetFromRunStory,
  reactionTargetFromDecision,
  resetReactionStoreForTests,
  REACTION_RATE_LIMITS,
  checkGlobalReactionRateLimit,
} from "@/social/reactions";
import { recordReactionRateEvent } from "@/social/reactions/rateLimit";

describe("contextual reaction vocabulary", () => {
  it("ships the initial ten contextual reactions as configurable domain data", () => {
    const labels = getActiveReactionVocabulary().map((r) => r.label);
    expect(labels).toEqual([
      "Smart Move",
      "Too Risky",
      "Long-Term Play",
      "I Would Negotiate",
      "People Over Profit",
      "Great Recovery",
      "I Tried This",
      "What If?",
      "Teach Me",
      "Unexpected",
    ]);
    expect(REACTION_VOCABULARY.every((r) => r.telemetryTag.length > 0)).toBe(true);
  });
});

describe("contextual reaction service", () => {
  const reactorA = "gh_100";
  const reactorB = "gh_200";

  beforeEach(() => {
    vi.stubGlobal("localStorage", createMockStorage());
    resetReactionStoreForTests();
    resetSocialObjectStoreForTests();
    vi.spyOn(analytics, "track").mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    resetReactionStoreForTests();
    resetSocialObjectStoreForTests();
  });

  it("allows one reaction per user with change and remove", () => {
    const target = reactionTargetFromRunStory({
      id: "story_1",
      runId: "ru_1",
      decisionId: "de_1",
      openedAt: new Date().toISOString(),
    });
    target.visibility = "unlisted";

    const viewer = { reactorId: reactorA };
    let result = setContextualReaction(target, "smart_move", viewer);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.view.myReactionId).toBe("smart_move");
      expect(result.view.aggregates.find((a) => a.reactionId === "smart_move")?.count).toBe(1);
    }

    result = setContextualReaction(target, "too_risky", viewer);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.view.myReactionId).toBe("too_risky");
      expect(result.view.aggregates.find((a) => a.reactionId === "smart_move")?.count).toBe(0);
      expect(result.view.aggregates.find((a) => a.reactionId === "too_risky")?.count).toBe(1);
    }

    const removed = removeContextualReaction(target, viewer);
    expect(removed.ok).toBe(true);
    if (removed.ok) {
      expect(removed.view.myReactionId).toBeNull();
      expect(removed.view.aggregates.find((a) => a.reactionId === "too_risky")?.count).toBe(0);
    }
  });

  it("aggregates counts in vocabulary order, not popularity order", () => {
    const target = reactionTargetFromRunStory({
      id: "story_pop",
      runId: "ru_pop",
      decisionId: "de_pop",
      sharedAt: new Date().toISOString(),
    });

    setContextualReaction(target, "unexpected", { reactorId: reactorA });
    setContextualReaction(target, "unexpected", { reactorId: reactorB });
    setContextualReaction(target, "smart_move", { reactorId: "gh_300" });

    const view = buildReactionView(target, { reactorId: reactorA });
    const orderedIds = view.aggregates.map((a) => a.reactionId);
    expect(orderedIds).toEqual(getActiveReactionVocabulary().map((v) => v.id));
    expect(view.aggregates.find((a) => a.reactionId === "unexpected")?.count).toBe(2);
    expect(view.aggregates.find((a) => a.reactionId === "smart_move")?.count).toBe(1);
  });

  it("requires authentication to react", () => {
    const target = reactionTargetFromRunStory({
      id: "story_auth",
      runId: "ru_auth",
      decisionId: "de_auth",
      sharedAt: new Date().toISOString(),
    });
    const result = setContextualReaction(target, "smart_move", { reactorId: null });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe("not_authenticated");
  });

  it("respects privacy on private targets", () => {
    const target = reactionTargetFromDecision({
      timelineId: "tl_1",
      entryTimestamp: "2026-08-25T12:00:00.000Z",
      visibility: "private",
      ownerId: reactorA,
    });

    const stranger = setContextualReaction(target, "teach_me", { reactorId: reactorB, ownerId: reactorA });
    expect(stranger.ok).toBe(false);
    if (!stranger.ok) expect(stranger.code).toBe("not_visible");

    const owner = setContextualReaction(target, "teach_me", { reactorId: reactorA, ownerId: reactorA });
    expect(owner.ok).toBe(true);
  });

  it("emits telemetry on set and remove", async () => {
    const target = reactionTargetFromRunStory({
      id: "story_tel",
      runId: "ru_tel",
      decisionId: "de_tel",
      sharedAt: new Date().toISOString(),
    });
    setContextualReaction(target, "long_term_play", { reactorId: reactorA });
    removeContextualReaction(target, { reactorId: reactorA });

    expect(analytics.track).toHaveBeenCalledWith(
      "reaction_set",
      expect.objectContaining({
        targetKind: "run_story",
        reactionId: "long_term_play",
        telemetryTag: "long_term_play",
      }),
    );
    expect(analytics.track).toHaveBeenCalledWith(
      "reaction_removed",
      expect.objectContaining({
        targetKind: "run_story",
        reactionId: "long_term_play",
      }),
    );
  });

  it("rate limits burst reaction changes", () => {
    const target = reactionTargetFromRunStory({
      id: "story_rate",
      runId: "ru_rate",
      decisionId: "de_rate",
      sharedAt: new Date().toISOString(),
    });
    const viewer = { reactorId: reactorA };

    for (let i = 0; i < REACTION_RATE_LIMITS.maxChangesPerTargetPerHour; i++) {
      const ids = ["smart_move", "too_risky", "long_term_play", "what_if"];
      const r = setContextualReaction(target, ids[i % ids.length]!, viewer);
      expect(r.ok).toBe(true);
    }

    const blocked = setContextualReaction(target, "unexpected", viewer);
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) expect(blocked.code).toBe("rate_limited");
  });

  it("rate limits global reaction volume", () => {
    for (let i = 0; i < REACTION_RATE_LIMITS.maxActionsPerWindow; i++) {
      recordReactionRateEvent(reactorA, `run_story:story_global_${i}`);
    }
    const blocked = checkGlobalReactionRateLimit();
    expect(blocked.ok).toBe(false);
  });
});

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
