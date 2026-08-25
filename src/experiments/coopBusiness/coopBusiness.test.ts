import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  assignRoles,
  allRolesCovered,
  playerBriefings,
  COOP_DECISIONS,
  createCoopSession,
  startRound,
  advanceBriefing,
  proceedToVote,
  castVote,
  continueAfterReveal,
  completeCoopSession,
  computeCoopMetrics,
  listCoopTelemetry,
  shouldLaunchCoopExperimentFromUrl,
  coopBusinessExperimentEnabled,
} from "@/experiments/coopBusiness";

vi.mock("@/experiments/coopBusiness/flags", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./flags")>();
  return {
    ...actual,
    coopBusinessExperimentEnabled: () => true,
    shouldLaunchCoopExperimentFromUrl: () => true,
  };
});

function setupStorage() {
  const store = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, value),
    removeItem: (key: string) => store.delete(key),
    clear: () => store.clear(),
    get length() {
      return store.size;
    },
    key: (index: number) => [...store.keys()][index] ?? null,
  });
  return store;
}

function runBriefings(session: ReturnType<typeof createCoopSession>) {
  let s = session;
  while (s.phase === "briefing") {
    s = advanceBriefing(s);
  }
  return s;
}

function runRoundToReveal(session: ReturnType<typeof createCoopSession>, votes: string[]) {
  let s = runBriefings(session);
  expect(s.phase).toBe("communicate");
  s = proceedToVote(s);
  for (let i = 0; i < votes.length; i++) {
    s = castVote(s, s.players[i]!.id, votes[i]!);
  }
  return s;
}

describe("Co-op Business Experiment", () => {
  beforeEach(() => {
    setupStorage();
    vi.stubGlobal("window", {
      location: { search: "?experiment=coop-business" },
    });
  });

  it("assigns asymmetric roles for 2–4 players", () => {
    const two = assignRoles(2, ["A", "B"]);
    expect(two).toHaveLength(2);
    expect(allRolesCovered(two)).toEqual(["finance", "operations", "marketing", "people"]);

    const three = assignRoles(3, ["A", "B", "C"]);
    expect(three[0]?.roles).toEqual(["finance"]);
    expect(three[1]?.roles).toEqual(["operations"]);
    expect(three[2]?.roles).toEqual(["marketing", "people"]);

    const four = assignRoles(4, ["A", "B", "C", "D"]);
    expect(four.map((p) => p.roles)).toEqual([
      ["finance"],
      ["operations"],
      ["marketing"],
      ["people"],
    ]);
  });

  it("filters private briefings per player roles", () => {
    const players = assignRoles(2, ["Fin", "Mkt"]);
    const decision = COOP_DECISIONS[0]!;
    const financeOnly = playerBriefings(players[0]!, decision.briefings);
    expect(financeOnly.map((b) => b.role)).toEqual(["finance", "operations"]);
    const marketingOnly = playerBriefings(players[1]!, decision.briefings);
    expect(marketingOnly.map((b) => b.role)).toEqual(["marketing", "people"]);
  });

  it("records disagreement and communication prompts", () => {
    let session = createCoopSession(2, ["A", "B"]);
    session = startRound(session);
    session = runRoundToReveal(session, ["hold_19", "match_18"]);

    expect(session.phase).toBe("reveal");
    expect(session.rounds).toHaveLength(1);
    expect(session.rounds[0]?.hadDisagreement).toBe(true);
    expect(session.communicationPromptsTotal).toBeGreaterThanOrEqual(2);

    const metrics = computeCoopMetrics(session);
    expect(metrics.decision_disagreement_count).toBe(1);
    expect(metrics.communication_prompts_triggered).toBeGreaterThanOrEqual(2);
  });

  it("completes a full session with metrics", () => {
    let session = createCoopSession(4, ["A", "B", "C", "D"]);
    for (let round = 0; round < COOP_DECISIONS.length; round++) {
      session = startRound(session);
      const unanimous = COOP_DECISIONS[round]!.options[0]!.id;
      session = runRoundToReveal(
        session,
        session.players.map(() => unanimous),
      );
      if (session.phase === "reveal") {
        session = continueAfterReveal(session);
      }
    }

    expect(session.phase).toBe("debrief");
    session = completeCoopSession(session, 4);
    const metrics = computeCoopMetrics(session);
    expect(metrics.rounds_completed).toBe(3);
    expect(metrics.desire_to_play_again).toBe(4);
    expect(metrics.business_outcome_score).not.toBeNull();
    expect(listCoopTelemetry(session.sessionId).length).toBeGreaterThan(0);
  });

  it("respects experiment URL gate", () => {
    expect(coopBusinessExperimentEnabled()).toBe(true);
    expect(shouldLaunchCoopExperimentFromUrl()).toBe(true);
  });
});
