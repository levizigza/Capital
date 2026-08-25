import type { DiscoveryCollectionDefinition } from "../types";

/** Transparent collection configs — each mixes multiple strategies; never popularity alone. */
export const DISCOVERY_COLLECTIONS: DiscoveryCollectionDefinition[] = [
  {
    id: "new",
    title: "New",
    tagline: "Fresh publishes from the community.",
    icon: "✨",
    maxItems: 12,
    strategies: [
      { strategyId: "recency", weight: 0.7 },
      { strategyId: "completion_quality", weight: 0.3 },
    ],
  },
  {
    id: "staff_picks",
    title: "Staff Picks",
    tagline: "Curated by Capital — not algorithmic hype.",
    icon: "⭐",
    maxItems: 10,
    strategies: [
      { strategyId: "staff_curated", weight: 0.75 },
      { strategyId: "completion_quality", weight: 0.25 },
    ],
  },
  {
    id: "friends_played",
    title: "Friends Played",
    tagline: "Scenarios people you know tried recently.",
    icon: "👥",
    maxItems: 10,
    strategies: [
      { strategyId: "friends_played", weight: 0.65 },
      { strategyId: "recency", weight: 0.35 },
    ],
  },
  {
    id: "most_remixed",
    title: "Most Remixed",
    tagline: "Stories others built on — quality-weighted remix depth.",
    icon: "🔀",
    maxItems: 10,
    strategies: [
      { strategyId: "remix_depth", weight: 0.55 },
      { strategyId: "completion_quality", weight: 0.45 },
    ],
  },
  {
    id: "hidden_gems",
    title: "Hidden Gems",
    tagline: "Under-seen scenarios with strong completion rates.",
    icon: "💎",
    maxItems: 10,
    strategies: [{ strategyId: "hidden_gem", weight: 1 }],
  },
  {
    id: "educational_picks",
    title: "Educational Picks",
    tagline: "Teach budgeting, debt, and career tradeoffs.",
    icon: "📚",
    maxItems: 12,
    strategies: [
      { strategyId: "educational_fit", weight: 0.7 },
      { strategyId: "completion_quality", weight: 0.3 },
    ],
  },
  {
    id: "weird_experiments",
    title: "Weird Experiments",
    tagline: "Playful outliers and high-variance what-ifs.",
    icon: "🧪",
    maxItems: 10,
    strategies: [
      { strategyId: "weirdness", weight: 0.65 },
      { strategyId: "discussion_signal", weight: 0.35 },
    ],
  },
  {
    id: "great_discussions",
    title: "Great Discussions",
    tagline: "Scenarios people share and react to.",
    icon: "💬",
    maxItems: 10,
    strategies: [
      { strategyId: "discussion_signal", weight: 0.6 },
      { strategyId: "completion_quality", weight: 0.4 },
    ],
  },
  {
    id: "popular_this_week",
    title: "Popular This Week",
    tagline: "Weekly momentum blended with completion — not all-time clicks.",
    icon: "📈",
    maxItems: 10,
    strategies: [
      { strategyId: "weekly_velocity", weight: 0.4 },
      { strategyId: "completion_quality", weight: 0.35 },
      { strategyId: "recency", weight: 0.25 },
    ],
  },
  {
    id: "recently_updated",
    title: "Recently Updated",
    tagline: "Latest version in a scenario lineage.",
    icon: "🔄",
    maxItems: 10,
    strategies: [
      { strategyId: "version_freshness", weight: 0.75 },
      { strategyId: "recency", weight: 0.25 },
    ],
  },
];

export function getCollectionDefinition(id: DiscoveryCollectionDefinition["id"]) {
  return DISCOVERY_COLLECTIONS.find((c) => c.id === id) ?? null;
}

export function describeCollectionRanking(collection: DiscoveryCollectionDefinition): string {
  return collection.strategies
    .map((s) => `${s.strategyId} (${Math.round(s.weight * 100)}%)`)
    .join(" + ");
}
