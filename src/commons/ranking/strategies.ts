import type { RankingStrategyRegistry } from "./types";

function clamp01(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.min(1, Math.max(0, n));
}

function daysSince(iso: string, nowIso: string): number {
  return (Date.parse(nowIso) - Date.parse(iso)) / (1000 * 60 * 60 * 24);
}

export const RANKING_STRATEGIES: RankingStrategyRegistry = {
  recency: {
    id: "recency",
    label: "Recency",
    description: "Newer publishes rank higher — favors fresh scenarios.",
    isRawPopularity: false,
    score: (signals, version, ctx) => {
      const days = daysSince(version.publishedAt, ctx.now);
      const normalized = clamp01(1 - days / 30);
      return { normalized, detail: `Published ${Math.round(days)} day(s) ago.` };
    },
  },

  staff_curated: {
    id: "staff_curated",
    label: "Staff curated",
    description: "Hand-picked by Capital staff — not algorithmic hype.",
    isRawPopularity: false,
    score: (_signals, version, ctx) => {
      const picked = ctx.staffPickVersionIds.includes(version.versionId);
      return {
        normalized: picked ? 1 : 0,
        detail: picked ? "Staff pick." : "Not on staff list.",
      };
    },
  },

  friends_played: {
    id: "friends_played",
    label: "Friends played",
    description: "Scenarios your friends recently played — social, not global popularity.",
    isRawPopularity: false,
    score: (_signals, version, ctx) => {
      const played = ctx.friendPlayedVersionIds.includes(version.versionId);
      return {
        normalized: played ? 1 : 0,
        detail: played ? "A friend played this." : "No friend activity.",
      };
    },
  },

  remix_depth: {
    id: "remix_depth",
    label: "Remix depth",
    description: "How often others build on this scenario — blended, not raw counts alone.",
    isRawPopularity: false,
    score: (signals) => {
      const normalized = clamp01(signals.remixLineageCount / 8);
      return {
        normalized,
        detail: `${signals.remixLineageCount} downstream remix reference(s).`,
      };
    },
  },

  completion_quality: {
    id: "completion_quality",
    label: "Completion quality",
    description: "Players who start tend to finish — quality over clicks.",
    isRawPopularity: false,
    score: (signals) => ({
      normalized: clamp01(signals.completionRate),
      detail: `${Math.round(signals.completionRate * 100)}% completion rate.`,
    }),
  },

  hidden_gem: {
    id: "hidden_gem",
    label: "Hidden gem",
    description: "High completion with low impressions — under-discovered quality.",
    isRawPopularity: false,
    score: (signals) => {
      const underSeen = clamp01(1 - signals.impressions / 50);
      const quality = clamp01(signals.completionRate);
      const normalized = underSeen * 0.55 + quality * 0.45;
      return {
        normalized,
        detail: `${signals.impressions} impressions, ${Math.round(signals.completionRate * 100)}% complete.`,
      };
    },
  },

  educational_fit: {
    id: "educational_fit",
    label: "Educational fit",
    description: "Teaches budgeting, debt, or career skills — not engagement bait.",
    isRawPopularity: false,
    score: (_signals, version) => {
      const goal = version.snapshot.parameters.characterGoal;
      const template = version.snapshot.templateId;
      const educationalGoals = new Set([
        "learn_budgeting",
        "pay_off_debt",
        "build_emergency_fund",
        "save_for_home",
      ]);
      const educationalTemplates = new Set([
        "first_job",
        "debt_escape",
        "first_apartment",
        "home_purchase",
        "economic_recession",
      ]);
      let normalized = 0;
      if (educationalGoals.has(goal)) normalized += 0.6;
      if (educationalTemplates.has(template)) normalized += 0.4;
      return {
        normalized: clamp01(normalized),
        detail: `Goal: ${goal}, template: ${template}.`,
      };
    },
  },

  weirdness: {
    id: "weirdness",
    label: "Weird experiment",
    description: "Unusual templates or high event variance — playful outliers.",
    isRawPopularity: false,
    score: (_signals, version) => {
      const scale = version.snapshot.parameters.eventProbabilityScale;
      const weirdTemplates = new Set(["starting_business", "career_change", "blank_canvas"]);
      let normalized = weirdTemplates.has(version.snapshot.templateId) ? 0.5 : 0.2;
      if (scale > 1.3) normalized += 0.35;
      if (version.snapshot.title.toLowerCase().includes("remix")) normalized += 0.1;
      return {
        normalized: clamp01(normalized),
        detail: `Event scale ${scale}, template ${version.snapshot.templateId}.`,
      };
    },
  },

  discussion_signal: {
    id: "discussion_signal",
    label: "Discussion signal",
    description: "Shares and reactions — conversation, not raw play volume.",
    isRawPopularity: false,
    score: (signals) => {
      const normalized = clamp01((signals.shares * 0.12 + signals.reactions * 0.08) / 3);
      return {
        normalized,
        detail: `${signals.shares} shares, ${signals.reactions} reactions.`,
      };
    },
  },

  weekly_velocity: {
    id: "weekly_velocity",
    label: "Weekly momentum",
    description: "Recent play starts this week — time-boxed, not all-time popularity.",
    isRawPopularity: true,
    score: (signals) => {
      const normalized = clamp01(signals.weeklyPlayStarts / 20);
      return {
        normalized,
        detail: `${signals.weeklyPlayStarts} play start(s) this week.`,
      };
    },
  },

  version_freshness: {
    id: "version_freshness",
    label: "Recently updated",
    description: "Latest version publish or update in a lineage.",
    isRawPopularity: false,
    score: (_signals, version, ctx) => {
      const lineage = ctx.allVersions.filter((v) => v.creationId === version.creationId);
      const latest = lineage.sort((a, b) => b.versionNumber - a.versionNumber)[0];
      const isLatest = latest?.versionId === version.versionId;
      const days = daysSince(version.publishedAt, ctx.now);
      const normalized = isLatest ? clamp01(1 - days / 14) : 0;
      return {
        normalized,
        detail: isLatest ? `Latest v${version.versionNumber}, ${Math.round(days)}d ago.` : "Superseded version.",
      };
    },
  },
};

export function getRankingStrategy(id: string) {
  return RANKING_STRATEGIES[id] ?? null;
}

export function listRankingStrategies() {
  return Object.values(RANKING_STRATEGIES);
}
