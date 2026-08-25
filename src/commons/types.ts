/**
 * Capital Commons — transparent, modular discovery for community scenarios.
 * No black-box engagement-maximizing algorithms.
 */

import type { ScenarioPublishedVersion } from "@/scenarioBuilder/provenance/types";

export const DISCOVERY_COLLECTION_IDS = [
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
] as const;

export type DiscoveryCollectionId = (typeof DISCOVERY_COLLECTION_IDS)[number];

export const COMMONS_ENGAGEMENT_EVENTS = [
  "impression",
  "open",
  "play_start",
  "play_complete",
  "replay",
  "remix",
  "save",
  "share",
  "reaction",
] as const;

export type CommonsEngagementEvent = (typeof COMMONS_ENGAGEMENT_EVENTS)[number];

export type CommonsTelemetryRecord = {
  id: string;
  event: CommonsEngagementEvent;
  versionId: string;
  creationId: string;
  playerId?: string;
  collectionId?: DiscoveryCollectionId;
  ts: string;
};

export type ScenarioEngagementSignals = {
  versionId: string;
  creationId: string;
  impressions: number;
  opens: number;
  playStarts: number;
  playCompletes: number;
  replays: number;
  remixes: number;
  saves: number;
  shares: number;
  reactions: number;
  /** Derived — not used as sole ranking signal. */
  completionRate: number;
  weeklyPlayStarts: number;
  remixLineageCount: number;
};

export type RankingContext = {
  now: string;
  staffPickVersionIds: string[];
  friendPlayedVersionIds: string[];
  allVersions: ScenarioPublishedVersion[];
};

export type RankingExplanationLine = {
  strategyId: string;
  label: string;
  weight: number;
  contribution: number;
  detail: string;
};

export type RankedScenarioItem = {
  versionId: string;
  creationId: string;
  title: string;
  icon: string;
  creatorId: string;
  changeSummary: string;
  publishedAt: string;
  score: number;
  explanations: RankingExplanationLine[];
};

export type CollectionStrategyWeight = {
  strategyId: string;
  weight: number;
};

export type DiscoveryCollectionDefinition = {
  id: DiscoveryCollectionId;
  title: string;
  tagline: string;
  icon: string;
  /** Transparent strategy mix — documented in UI. */
  strategies: CollectionStrategyWeight[];
  maxItems: number;
};

export type DiscoveryCollectionResult = {
  collection: DiscoveryCollectionDefinition;
  items: RankedScenarioItem[];
  rankingSummary: string;
};

export type CommonsTelemetryStoreV1 = {
  schemaVersion: 1;
  updatedAt: string;
  events: CommonsTelemetryRecord[];
};

export type CommonsConfigStoreV1 = {
  schemaVersion: 1;
  updatedAt: string;
  staffPickVersionIds: string[];
  friendPlayedVersionIds: string[];
};

export const COMMONS_TELEMETRY_STORE_KEY = "capital_commons_telemetry_v1";
export const COMMONS_CONFIG_STORE_KEY = "capital_commons_config_v1";
export const COMMONS_TELEMETRY_SCHEMA_VERSION = 1 as const;
export const COMMONS_CONFIG_SCHEMA_VERSION = 1 as const;

export type TrackCommonsEventInput = {
  event: CommonsEngagementEvent;
  versionId: string;
  creationId: string;
  playerId?: string;
  collectionId?: DiscoveryCollectionId;
};
