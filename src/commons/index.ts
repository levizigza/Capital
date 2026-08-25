export type {
  DiscoveryCollectionId,
  DiscoveryCollectionDefinition,
  DiscoveryCollectionResult,
  RankedScenarioItem,
  RankingExplanationLine,
  CommonsEngagementEvent,
  ScenarioEngagementSignals,
  TrackCommonsEventInput,
} from "./types";

export {
  DISCOVERY_COLLECTION_IDS,
  COMMONS_ENGAGEMENT_EVENTS,
} from "./types";

export { DISCOVERY_COLLECTIONS, getCollectionDefinition, describeCollectionRanking } from "./collections";

export {
  getDiscoverySurface,
  getDiscoveryCollection,
  recordCommonsEngagement,
  commonsBootstrap,
  listRankingStrategies,
  rankCollection,
  rankAllCollections,
  trackCommonsEvent,
} from "./service";

export { capitalCommonsEnabled } from "./flags";

export { validateStrategyMix, compositeScore } from "./ranking/types";
export { RANKING_STRATEGIES, getRankingStrategy } from "./ranking/strategies";
export { explainRanking } from "./ranking/engine";

export { buildEngagementSignals } from "./signals";
export { getCommonsConfig, setStaffPicks } from "./configStore";
