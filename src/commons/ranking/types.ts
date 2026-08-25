import type {
  RankingContext,
  ScenarioEngagementSignals,
} from "../types";
import type { ScenarioPublishedVersion } from "@/scenarioBuilder/provenance/types";

/** Pluggable, transparent ranking strategy — no opaque ML. */
export type RankingStrategy = {
  id: string;
  label: string;
  description: string;
  /** When true, cannot be the only strategy on a collection. */
  isRawPopularity: boolean;
  score: (
    signals: ScenarioEngagementSignals,
    version: ScenarioPublishedVersion,
    ctx: RankingContext,
  ) => { normalized: number; detail: string };
};

export type RankingStrategyRegistry = Record<string, RankingStrategy>;

export type CompositeRankingResult = {
  score: number;
  explanations: {
    strategyId: string;
    label: string;
    weight: number;
    contribution: number;
    detail: string;
  }[];
};

export function compositeScore(
  strategies: { strategy: RankingStrategy; weight: number }[],
  signals: ScenarioEngagementSignals,
  version: ScenarioPublishedVersion,
  ctx: RankingContext,
): CompositeRankingResult {
  let totalWeight = 0;
  let weightedSum = 0;
  const explanations: CompositeRankingResult["explanations"] = [];

  for (const { strategy, weight } of strategies) {
    if (weight <= 0) continue;
    const result = strategy.score(signals, version, ctx);
    const contribution = result.normalized * weight;
    weightedSum += contribution;
    totalWeight += weight;
    explanations.push({
      strategyId: strategy.id,
      label: strategy.label,
      weight,
      contribution,
      detail: result.detail,
    });
  }

  const score = totalWeight > 0 ? weightedSum / totalWeight : 0;
  return { score, explanations };
}

export function validateStrategyMix(
  strategies: { strategy: RankingStrategy; weight: number }[],
): { ok: true } | { ok: false; message: string } {
  const active = strategies.filter((s) => s.weight > 0);
  if (active.length === 0) {
    return { ok: false, message: "Collection must include at least one ranking strategy." };
  }

  const popularityWeight = active
    .filter((s) => s.strategy.isRawPopularity)
    .reduce((sum, s) => sum + s.weight, 0);
  const totalWeight = active.reduce((sum, s) => sum + s.weight, 0);
  const nonPopularityWeight = totalWeight - popularityWeight;

  if (active.length === 1 && active[0]!.strategy.isRawPopularity) {
    return {
      ok: false,
      message: "Raw popularity cannot be the only ranking signal — add another strategy.",
    };
  }

  if (popularityWeight > 0 && nonPopularityWeight <= 0) {
    return {
      ok: false,
      message: "Raw popularity must be blended with at least one non-popularity strategy.",
    };
  }

  if (popularityWeight / totalWeight > 0.6) {
    return {
      ok: false,
      message: "Raw popularity weight cannot exceed 60% of a collection's ranking mix.",
    };
  }

  return { ok: true };
}
