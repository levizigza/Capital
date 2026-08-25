import { listAllPublishedVersions } from "@/scenarioBuilder/provenance/store";
import { seedDemoCommonsConfig } from "./configStore";
import { rankAllCollections, rankCollection } from "./ranking/engine";
import { DISCOVERY_COLLECTIONS } from "./collections";
import { listRankingStrategies } from "./ranking/strategies";
import { trackCommonsEvent } from "./telemetry";
import type { DiscoveryCollectionId, TrackCommonsEventInput } from "./types";

export function commonsBootstrap(): void {
  const publicIds = listAllPublishedVersions()
    .filter((v) => v.visibility === "public")
    .map((v) => v.versionId);
  seedDemoCommonsConfig(publicIds);
}

export function getDiscoverySurface() {
  commonsBootstrap();
  return rankAllCollections();
}

export function getDiscoveryCollection(collectionId: DiscoveryCollectionId) {
  commonsBootstrap();
  return rankCollection(collectionId);
}

export function recordCommonsEngagement(input: TrackCommonsEventInput) {
  void trackCommonsEvent(input);
}

export {
  DISCOVERY_COLLECTIONS,
  listRankingStrategies,
  rankCollection,
  rankAllCollections,
  trackCommonsEvent,
};

export type {
  DiscoveryCollectionId,
  DiscoveryCollectionResult,
  RankedScenarioItem,
  CommonsEngagementEvent,
  RankingExplanationLine,
} from "./types";
