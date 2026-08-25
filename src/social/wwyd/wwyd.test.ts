import { describe, expect, it, beforeEach, afterEach, vi } from "vitest";

import type { DecisionEntry, DecisionTimeline } from "@/islands/decisionTimeline";
import { analytics } from "@/islands/analytics";

import {
  buildComparison,
  buildOptionLabels,
  createOrGetWwydChallenge,
  answerWwydChallenge,
  openWwydChallenge,
  generateWwydChallenge,
  isEligibleDecisionEntry,
  pickEligibleEntry,
  resetWwydStoreForTests,
} from "@/social/wwyd";

describe("wwyd eligibility", () => {
  it("requires at least two distinct options", () => {
    const entry = sampleEntry({ alternatives: [] });
    expect(isEligibleDecisionEntry(entry)).toBe(false);
    expect(buildOptionLabels({ ...entry, alternatives: ["Rent longer", "Buy now"] }).length).toBe(3);
    expect(isEligibleDecisionEntry({ ...entry, alternatives: ["Rent longer", "Buy now"] })).toBe(true);
  });

  it("picks highest impact eligible entry from completed runs", () => {
    const timeline = sampleTimeline([
      sampleEntry({ impactScore: 3, alternatives: ["A"] }),
      sampleEntry({ impactScore: 12, alternatives: ["Wait", "Pass"] }),
    ]);
    const picked = pickEligibleEntry(timeline);
    expect(picked?.impactScore).toBe(12);
  });
});

describe("wwyd challenge lifecycle", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", createMockStorage());
    resetWwydStoreForTests();
    vi.spyOn(analytics, "track").mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    resetWwydStoreForTests();
  });

  it("generates a challenge with hidden original choice and known information", () => {
    const timeline = sampleTimeline([sampleEntry({ alternatives: ["Wait", "Pass"] })]);
    const challenge = generateWwydChallenge(timeline, timeline.entries[0]!);
    expect(challenge).not.toBeNull();
    expect(challenge!.situation).toContain("Risky offer");
    expect(challenge!.options.length).toBeGreaterThanOrEqual(2);
    expect(challenge!.knownInformation.stateLines.length).toBeGreaterThan(0);
    expect(challenge!.options.some((o) => o.id === challenge!.originalOptionId)).toBe(true);
  });

  it("tracks challenge_created, challenge_opened, challenge_answered, and choice_divergence", async () => {
    const timeline = sampleTimeline([sampleEntry({ alternatives: ["Wait", "Pass"] })]);
    const challenge = createOrGetWwydChallenge(timeline, 0);
    expect(challenge).not.toBeNull();

    openWwydChallenge(challenge!.id);
    const alt = challenge!.options.find((o) => o.id !== challenge!.originalOptionId)!;
    const result = answerWwydChallenge(challenge!.id, alt.id);
    expect(result.ok).toBe(true);

    expect(analytics.track).toHaveBeenCalledWith(
      "challenge_created",
      expect.objectContaining({ challengeId: challenge!.id }),
    );
    expect(analytics.track).toHaveBeenCalledWith(
      "challenge_opened",
      expect.objectContaining({ challengeId: challenge!.id }),
    );
    expect(analytics.track).toHaveBeenCalledWith(
      "challenge_answered",
      expect.objectContaining({ matched: false }),
    );
    expect(analytics.track).toHaveBeenCalledWith(
      "choice_divergence",
      expect.objectContaining({ challengeId: challenge!.id }),
    );
  });

  it("tracks choice_match when responder picks the original option", () => {
    const timeline = sampleTimeline([sampleEntry({ alternatives: ["Wait", "Pass"] })]);
    const challenge = createOrGetWwydChallenge(timeline, 0)!;
    const result = answerWwydChallenge(challenge.id, challenge.originalOptionId);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.matched).toBe(true);
    expect(analytics.track).toHaveBeenCalledWith(
      "choice_match",
      expect.objectContaining({ challengeId: challenge.id }),
    );
  });

  it("does not declare a universal correct answer in comparison copy", () => {
    const entry = sampleEntry({ alternatives: ["Wait", "Pass"] });
    const comparison = buildComparison(entry, "Wait");
    expect(comparison.divergenceNote).toContain("compare reasoning");
    expect(comparison.divergenceNote?.toLowerCase()).not.toContain("correct");
    expect(comparison.divergenceNote?.toLowerCase()).not.toContain("wrong");
    expect(comparison.alternatePathsNote).toContain("only logged the outcome");
  });

  it("dedupes challenges by decision id", () => {
    const timeline = sampleTimeline([sampleEntry({ alternatives: ["Wait", "Pass"] })]);
    const a = createOrGetWwydChallenge(timeline, 0);
    const b = createOrGetWwydChallenge(timeline, 0);
    expect(a?.id).toBe(b?.id);
    expect(analytics.track).toHaveBeenCalledWith(
      "challenge_created",
      expect.objectContaining({ challengeId: a!.id }),
    );
    expect(
      (analytics.track as ReturnType<typeof vi.fn>).mock.calls.filter(
        (c) => c[0] === "challenge_created",
      ).length,
    ).toBe(1);
  });
});

function sampleTimeline(entries: DecisionEntry[]): DecisionTimeline {
  return {
    id: "tl_wwyd_test",
    startedAt: "2026-08-25T10:00:00.000Z",
    completedAt: "2026-08-25T10:05:00.000Z",
    success: true,
    score: 80,
    context: {
      islandId: "cove",
      islandName: "Coincraft Cove",
      minigameId: "board",
      minigameName: "Harbor Board",
    },
    entries,
  };
}

function sampleEntry(overrides: Partial<DecisionEntry> = {}): DecisionEntry {
  return {
    timestamp: "2026-08-25T10:02:00.000Z",
    context: { minigameId: "board" },
    action: {
      eventTitle: "Risky offer on the table",
      chosenLabel: "Take the deal",
      chosenIndex: 0,
    },
    alternatives: ["Wait"],
    stateDiff: "+$50, debt +$20",
    explanation: "The deal moved cash up but added debt.",
    causalExplanation: "Because cash was low, the upfront payment felt necessary.",
    stateBefore: { money: 120, score: 40, turn: 3, debt: 0, counters: {}, flags: {} },
    stateAfter: { money: 170, score: 45, turn: 3, debt: 20, counters: {}, flags: {} },
    impactScore: 8,
    ...overrides,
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
