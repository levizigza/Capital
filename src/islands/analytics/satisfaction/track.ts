/**
 * Educational Satisfaction event emitters — privacy-safe, player-invisible by default.
 * Wire at decision / consequence / Commons surfaces in phase v2.
 */

import { analytics } from "../../analytics";
import type { AnalyticsEventName } from "../../types";
import { SATISFACTION_PAYLOAD_ALLOWLIST } from "./types";

function sanitize(payload?: Record<string, unknown>): Record<string, unknown> {
  if (!payload) return {};
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(payload)) {
    if (SATISFACTION_PAYLOAD_ALLOWLIST.has(k)) out[k] = v;
  }
  return out;
}

async function emit(name: AnalyticsEventName, payload?: Record<string, unknown>): Promise<void> {
  await analytics.track(name, sanitize(payload));
}

export async function trackDecisionComprehensionConfirmed(
  payload: Record<string, unknown>,
): Promise<void> {
  await emit("decision_comprehension_confirmed", payload);
}

export async function trackCausalLinkAcknowledged(
  payload: Record<string, unknown>,
): Promise<void> {
  await emit("causal_link_acknowledged", payload);
}

export async function trackAlternateStrategyAttempted(
  payload: Record<string, unknown>,
): Promise<void> {
  await emit("alternate_strategy_attempted", payload);
}

export async function trackStrategyVariantSelected(
  payload: Record<string, unknown>,
): Promise<void> {
  await emit("strategy_variant_selected", payload);
}

export async function trackDecisionChanged(payload: Record<string, unknown>): Promise<void> {
  await emit("decision_changed", payload);
}

export async function trackDecisionTime(payload: Record<string, unknown> & { dwellMs: number }): Promise<void> {
  await emit("decision_time", payload);
}

export async function trackVoluntaryScenarioReturn(
  payload: Record<string, unknown>,
): Promise<void> {
  await emit("voluntary_scenario_return", payload);
}

export async function trackReasoningExplained(
  payload: Record<string, unknown> & { reasoningTag: string },
): Promise<void> {
  await emit("reasoning_explained", payload);
}

export async function trackStrategyImprovementDiscovered(
  payload: Record<string, unknown>,
): Promise<void> {
  await emit("strategy_improvement_discovered", payload);
}
