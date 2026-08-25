import { listAllPublishedVersions } from "@/scenarioBuilder/provenance/store";
import { getCollectionDefinition, describeCollectionRanking } from "../collections";
import { getCommonsConfig } from "../configStore";
import { buildEngagementSignals, countRemixReferences } from "../signals";
import { getRankingStrategy } from "./strategies";
import { compositeScore, validateStrategyMix } from "./types";
import type {
  DiscoveryCollectionId,
  DiscoveryCollectionResult,
  RankedScenarioItem,
  RankingContext,
} from "../types";

function publicVersions() {
  return listAllPublishedVersions().filter(
    (v) => v.visibility === "public" && v.moderationStatus === "approved",
  );
}

function buildContext(now: string): RankingContext {
  const config = getCommonsConfig();
  const allVersions = listAllPublishedVersions();
  return {
    now,
    staffPickVersionIds: config.staffPickVersionIds,
    friendPlayedVersionIds: config.friendPlayedVersionIds,
    allVersions,
  };
}

export function rankCollection(collectionId: DiscoveryCollectionId): DiscoveryCollectionResult {
  const collection = getCollectionDefinition(collectionId);
  if (!collection) {
    throw new Error(`Unknown collection: ${collectionId}`);
  }

  const strategies = collection.strategies
    .map((s) => {
      const strategy = getRankingStrategy(s.strategyId);
      return strategy ? { strategy, weight: s.weight } : null;
    })
    .filter(Boolean) as { strategy: NonNullable<ReturnType<typeof getRankingStrategy>>; weight: number }[];

  const mixCheck = validateStrategyMix(strategies);
  if (!mixCheck.ok) {
    throw new Error(mixCheck.message);
  }

  const now = new Date().toISOString();
  const ctx = buildContext(now);
  const candidates = publicVersions();

  const ranked: RankedScenarioItem[] = candidates
    .map((version) => {
      const remixLineageCount = countRemixReferences(version.versionId, ctx.allVersions);
      const signals = buildEngagementSignals(
        version.versionId,
        version.creationId,
        now,
        remixLineageCount,
      );
      const composite = compositeScore(strategies, signals, version, ctx);

      return {
        versionId: version.versionId,
        creationId: version.creationId,
        title: version.snapshot.title,
        icon: version.snapshot.icon,
        creatorId: version.creatorId,
        changeSummary: version.changeSummary,
        publishedAt: version.publishedAt,
        score: composite.score,
        explanations: composite.explanations,
      };
    })
    .filter((item) => item.score > 0 || collectionId === "new" || collectionId === "recently_updated")
    .sort((a, b) => b.score - a.score)
    .slice(0, collection.maxItems);

  return {
    collection,
    items: ranked,
    rankingSummary: describeCollectionRanking(collection),
  };
}

export function rankAllCollections(): DiscoveryCollectionResult[] {
  const ids: DiscoveryCollectionId[] = [
    "new",
    "staff_picks",
    "friends_played",
    "most_remixed",
    "hidden_gems",
    "educational_picks",
    "weird_experiments",
    "great_discussions",
    "popular_this_week",
    "recently_updated",
  ];
  return ids.map((id) => rankCollection(id));
}

export function explainRanking(item: RankedScenarioItem): string {
  return item.explanations
    .map((e) => `${e.label} (${Math.round(e.contribution * 100) / 100}): ${e.detail}`)
    .join(" · ");
}
