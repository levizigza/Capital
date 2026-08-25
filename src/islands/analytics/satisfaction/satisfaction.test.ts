import { describe, expect, it } from "vitest";

import type { AnalyticsEvent } from "../types";
import {
  analyzeEducationalSatisfaction,
  isHighDurationLowSatisfaction,
} from "./metrics";
import { ESI_COMPONENT_WEIGHTS } from "./types";

function ev(
  name: AnalyticsEvent["name"],
  elapsedMs: number,
  sessionId = "sess-1",
  extra: Record<string, unknown> = {},
): AnalyticsEvent {
  return {
    id: `e-${name}-${elapsedMs}-${Math.random().toString(36).slice(2, 7)}`,
    ts: new Date(Date.now() + elapsedMs).toISOString(),
    name,
    payload: { sessionId, elapsedMs, ...extra },
  };
}

describe("Educational Satisfaction metrics", () => {
  it("ESI component weights sum to 1 and exclude session duration", () => {
    const sum = Object.values(ESI_COMPONENT_WEIGHTS).reduce((a, b) => a + b, 0);
    expect(sum).toBeCloseTo(1, 5);
    expect(Object.keys(ESI_COMPONENT_WEIGHTS)).not.toContain("mean_session_duration_ms");
  });

  it("computes decision comprehension from presented + confirmed sessions", () => {
    const events = [
      ev("decision_presented", 1000),
      ev("decision_comprehension_confirmed", 2000),
      ev("decision_committed", 2500, "sess-1", { choiceId: "save" }),
    ];
    const snap = analyzeEducationalSatisfaction(events);
    expect(snap.decision_comprehension_rate).toBe(1);
    expect(snap.educational_satisfaction_index).not.toBeNull();
  });

  it("computes failure replay rate from failure + retry", () => {
    const events = [
      ev("failure_occurred", 1000),
      ev("retry_started", 1500),
      ev("commons_replay", 2000, "sess-1", { versionId: "cr_scn_x_v1" }),
    ];
    const snap = analyzeEducationalSatisfaction(events);
    expect(snap.failure_replay_rate).toBe(1);
  });

  it("computes scenario completion from commons play events", () => {
    const events = [
      ev("commons_play_start", 1000, "sess-1", { versionId: "cr_scn_x_v1" }),
      ev("commons_play_complete", 5000, "sess-1", { versionId: "cr_scn_x_v1" }),
    ];
    const snap = analyzeEducationalSatisfaction(events);
    expect(snap.scenario_completion_rate).toBe(1);
  });

  it("computes social learning index from share, reaction, remix", () => {
    const events = [
      ev("commons_play_start", 1000),
      ev("commons_share", 2000),
      ev("commons_reaction", 2500),
      ev("commons_remix", 3000),
    ];
    const snap = analyzeEducationalSatisfaction(events);
    expect(snap.social_learning_index).toBe(1);
  });

  it("flags high duration low satisfaction", () => {
    const snap = analyzeEducationalSatisfaction([
      ev("decision_presented", 25 * 60_000),
    ]);
    const longLow = {
      ...snap,
      mean_session_duration_ms: 25 * 60_000,
      educational_satisfaction_index: 0.2,
    };
    expect(isHighDurationLowSatisfaction(longLow)).toBe(true);
  });

  it("includes law against session length optimization", () => {
    const snap = analyzeEducationalSatisfaction([]);
    expect(snap.law).toMatch(/session length/i);
  });
});
