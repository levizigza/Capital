/**
 * Educational Satisfaction metrics — derived from local analytics events.
 * Session duration is diagnostic only; never part of ESI.
 */

import type { AnalyticsEvent } from "../../types";
import { groupEventsBySession } from "../funnel";
import { analyzeFtueMetrics } from "../ftue";
import {
  ESI_COMPONENT_WEIGHTS,
  type EducationalSatisfactionSnapshot,
} from "./types";

function rate(numer: number, denom: number): number | null {
  if (denom <= 0) return null;
  return Math.round((numer / denom) * 1000) / 1000;
}

function count(events: AnalyticsEvent[], names: string | string[]): number {
  const set = Array.isArray(names) ? names : [names];
  return events.filter((e) => set.includes(e.name)).length;
}

function sessionHas(events: AnalyticsEvent[], names: string | string[]): boolean {
  const set = Array.isArray(names) ? names : [names];
  return events.some((e) => set.includes(e.name));
}

function mean(nums: number[]): number | null {
  if (nums.length === 0) return null;
  return Math.round(nums.reduce((a, b) => a + b, 0) / nums.length);
}

function compositeIndex(components: Record<string, number | null>): number | null {
  let weighted = 0;
  let totalWeight = 0;
  for (const [id, weight] of Object.entries(ESI_COMPONENT_WEIGHTS)) {
    const v = components[id];
    if (v == null) continue;
    weighted += v * weight;
    totalWeight += weight;
  }
  if (totalWeight <= 0) return null;
  return Math.round((weighted / totalWeight) * 1000) / 1000;
}

/**
 * Aggregate Educational Satisfaction from local analytics.
 * Composes existing FTUE + Commons events with canonical ES events.
 */
export function analyzeEducationalSatisfaction(
  events: AnalyticsEvent[],
): EducationalSatisfactionSnapshot {
  const bySession = groupEventsBySession(events);
  const sessions = [...bySession.values()].filter((s) => s.length > 0);
  const sessionCount = sessions.length;

  let decisionSessions = 0;
  let comprehensionSessions = 0;
  let strategyExploreSessions = 0;

  let consequences = 0;
  let causalAck = 0;

  let failures = 0;
  let failureReplays = 0;

  let playStarts = 0;
  let playCompletes = 0;

  let returnSessions = 0;
  let voluntaryReturns = 0;

  let decisionSessionsForReasoning = 0;
  let reasoningExplained = 0;

  let replaySessions = 0;
  let strategyDiscoveries = 0;

  const durations: number[] = [];

  for (const sess of sessions) {
    const maxElapsed = Math.max(
      0,
      ...sess.map((e) => (typeof e.payload?.elapsedMs === "number" ? e.payload.elapsedMs : 0)),
    );
    if (maxElapsed > 0) durations.push(maxElapsed);

    if (sessionHas(sess, "decision_presented")) {
      decisionSessions += 1;
      decisionSessionsForReasoning += 1;
      if (
        sessionHas(sess, [
          "decision_comprehension_confirmed",
          "decision_committed",
        ])
      ) {
        comprehensionSessions += 1;
      }
    }

    if (
      sessionHas(sess, [
        "decision_changed",
        "alternate_strategy_attempted",
        "strategy_variant_selected",
      ])
    ) {
      strategyExploreSessions += 1;
    }

    consequences += count(sess, "consequence_displayed");
    causalAck += count(sess, "causal_link_acknowledged");

    const sessFailures = count(sess, "failure_occurred");
    failures += sessFailures;
    if (sessFailures > 0) {
      const replayed = sessionHas(sess, ["retry_started", "commons_replay", "retry_successful"]);
      if (replayed) failureReplays += 1;
    }

    playStarts += count(sess, ["commons_play_start", "scenario_builder_playtest"]);
    playCompletes += count(sess, ["commons_play_complete", "scenario_builder_completed"]);

    if (sessionHas(sess, "return_session")) {
      returnSessions += 1;
      if (
        sessionHas(sess, [
          "voluntary_scenario_return",
          "freeplay_entered",
          "commons_open",
        ])
      ) {
        voluntaryReturns += 1;
      }
    }

    reasoningExplained += count(sess, "reasoning_explained");

    if (sessionHas(sess, ["commons_replay", "retry_started", "scenario_builder_playtest"])) {
      replaySessions += 1;
      if (
        sessionHas(sess, [
          "strategy_improvement_discovered",
          "transfer_success",
        ])
      ) {
        strategyDiscoveries += 1;
      }
    }
  }

  const shares = count(events, "commons_share");
  const reactions = count(events, "commons_reaction");
  const remixes = count(events, "commons_remix");
  const socialDenom = Math.max(playCompletes, playStarts, sessionCount);
  const socialNumer = shares + reactions + remixes;
  const socialLearningIndex =
    socialDenom > 0 ? Math.min(1, Math.round((socialNumer / socialDenom) * 1000) / 1000) : null;

  const decisionComprehensionRate = rate(comprehensionSessions, decisionSessions);
  const causalUnderstandingRate = rate(causalAck, consequences);
  const failureReplayRate = rate(failureReplays, failures);
  const strategyExplorationRate = rate(strategyExploreSessions, Math.max(decisionSessions, sessionCount));
  const scenarioCompletionRate = rate(playCompletes, playStarts);
  const voluntaryReturnRate = rate(voluntaryReturns, Math.max(returnSessions, sessionCount));
  const reasoningArticulationRate = rate(reasoningExplained, decisionSessionsForReasoning);
  const strategyDiscoveryRate = rate(strategyDiscoveries, replaySessions);

  const components: Record<string, number | null> = {
    decision_comprehension_rate: decisionComprehensionRate,
    causal_understanding_rate: causalUnderstandingRate,
    failure_replay_rate: failureReplayRate,
    strategy_exploration_rate: strategyExplorationRate,
    scenario_completion_rate: scenarioCompletionRate,
    voluntary_return_rate: voluntaryReturnRate,
    social_learning_index: socialLearningIndex,
    reasoning_articulation_rate: reasoningArticulationRate,
    strategy_discovery_rate: strategyDiscoveryRate,
  };

  return {
    educational_satisfaction_index: compositeIndex(components),
    decision_comprehension_rate: decisionComprehensionRate,
    causal_understanding_rate: causalUnderstandingRate,
    failure_replay_rate: failureReplayRate,
    strategy_exploration_rate: strategyExplorationRate,
    scenario_completion_rate: scenarioCompletionRate,
    voluntary_return_rate: voluntaryReturnRate,
    social_learning_index: socialLearningIndex,
    reasoning_articulation_rate: reasoningArticulationRate,
    strategy_discovery_rate: strategyDiscoveryRate,
    mean_session_duration_ms: mean(durations),
    sessions: sessionCount,
    law: "Do not optimize primarily for session length or streak engagement.",
  };
}

/** Recompute ESI for a segment slice. */
export function analyzeEducationalSatisfactionBySegment(
  events: AnalyticsEvent[],
  segmentKey: string,
  segmentValue: string,
): EducationalSatisfactionSnapshot {
  const filtered = events.filter(
    (e) => String(e.payload?.[segmentKey] ?? "") === segmentValue,
  );
  return analyzeEducationalSatisfaction(filtered.length ? filtered : []);
}

/** Cross-check: high duration with low ESI is a damage signal. */
export function isHighDurationLowSatisfaction(
  snap: EducationalSatisfactionSnapshot,
  durationThresholdMs = 20 * 60_000,
  esiLow = 0.35,
): boolean {
  if (snap.mean_session_duration_ms == null || snap.educational_satisfaction_index == null) {
    return false;
  }
  return (
    snap.mean_session_duration_ms >= durationThresholdMs &&
    snap.educational_satisfaction_index <= esiLow
  );
}

/** FTUE transfer rate for cross-reference in export. */
export function satisfactionWithTransferContext(events: AnalyticsEvent[]) {
  return {
    satisfaction: analyzeEducationalSatisfaction(events),
    independentTransferRate: analyzeFtueMetrics(events).independent_transfer_rate,
  };
}
