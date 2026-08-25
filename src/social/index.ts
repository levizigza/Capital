export type {
  SocialObject,
  SocialObjectKind,
  SocialObjectStore,
  SocialObjectEnvelope,
  SocialVisibility,
  SocialPermissions,
  SocialProvenance,
  ParentRef,
  RemixSource,
  ShareMetadata,
  ModerationState,
  LegacyRef,
  CreatorObject,
  CircleObject,
  WorldObject,
  ScenarioObject,
  RunObject,
  DecisionObject,
  EventObject,
} from "./types";

export {
  SOCIAL_OBJECT_KINDS,
  SOCIAL_VISIBILITIES,
  MODERATION_STATUSES,
  SOCIAL_STORE_SCHEMA_VERSION,
  SOCIAL_STORE_KEY,
} from "./types";

export {
  createSocialObjectId,
  parseSocialObjectKind,
  isSocialObjectId,
} from "./ids";

export {
  defaultOwnerPermissions,
  defaultAudiencePermissions,
} from "./permissions";

export {
  stableStringify,
  computeContentHash,
  computeContentHashSync,
  createProvenance,
} from "./provenance";

export {
  ALLOWED_PARENT_KINDS,
  REQUIRED_PARENT_KIND,
  validateParentKinds,
  isValidHierarchy,
  parentRef,
  collectAncestorIds,
} from "./hierarchy";

export {
  SocialObjectSchema,
  SocialObjectStoreV1Schema,
  parseSocialObject,
  parseSocialObjectStore,
  safeParseSocialObject,
} from "./schema";

export {
  createCreatorObject,
  createCircleObject,
  createWorldObject,
  createScenarioObject,
  createRunObject,
  createDecisionObject,
  createEventObject,
  bumpSocialObjectVersion,
  createRemixSource,
} from "./create";

export {
  migrateSocialObjectStore,
  emptyStoreV1,
  type MigrationResult,
} from "./migrations/index";

export {
  loadSocialObjectStore,
  persistSocialObjectStore,
  ensureDeviceCreator,
  upsertSocialObject,
  getSocialObject,
  deleteSocialObject,
  querySocialObjectsByKind,
  querySocialObjectsByOwner,
  querySocialObjectsByParent,
  findByLegacyRef,
  resetSocialObjectStoreForTests,
  setSocialObjectStoreForTests,
  createEphemeralOwnerId,
} from "./store";

export {
  socialObjectFromVibeLevel,
  socialObjectFromIslandDefinition,
  socialObjectFromScenarioEvent,
  socialObjectFromDecisionTimeline,
  socialObjectFromDecisionEntry,
  socialObjectFromFamilyRoom,
  socialObjectFromHarborScarEvent,
  remixScenarioObject,
} from "./adapters/legacy";

export type { RunStoryCard, RunStoryKind } from "./stories";
export {
  tryGenerateRunStoryFromSaveDelta,
  tryGenerateRunStoryFromTimeline,
  onRunStoryGenerated,
  getLatestUnopenedRunStory,
  markRunStoryOpened,
  markRunStoryShared,
  shareRunStoryCard,
  runStoryPlainText,
  trackStoryGenerated,
  trackStoryOpened,
  trackStoryShared,
  STORY_TEMPLATES,
} from "./stories";

export type {
  ReactionDefinition,
  ReactionTargetKind,
  ReactionTargetRef,
  ReactionView,
  ReactionViewerContext,
  ReactorIdentity,
} from "./reactions";

export {
  REACTION_VOCABULARY,
  getActiveReactionVocabulary,
  buildReactionView,
  setContextualReaction,
  removeContextualReaction,
  reactionTargetFromRunStory,
  reactionTargetFromDecision,
  resolveReactorIdentity,
  resolveReactorIdentitySync,
  contextualReactionsEnabled,
  trackReactionViewed,
} from "./reactions";

export type {
  WwydChallenge,
  WwydComparison,
  WwydKnownInformation,
} from "./wwyd";

export {
  createOrGetWwydChallenge,
  openWwydChallenge,
  answerWwydChallenge,
  isEligibleDecisionEntry,
  isTimelineEligibleForWwyd,
  wwydEnabled,
} from "./wwyd";

export type {
  RemixParameters,
  RemixScenarioRecord,
  RemixLineage,
  EnabledCreatorTier,
} from "./remix";

export {
  CREATOR_LADDER,
  ENABLED_CREATOR_TIERS,
  DEFAULT_REMIX_PARAMETERS,
  validateRemixParameters,
  remixScenario,
  modifyScenario,
  formatRemixAttribution,
  remixModeEnabled,
  markScenarioApproved,
} from "./remix";
