export type {
  ReactionDefinition,
  ReactionTargetKind,
  ReactionTargetRef,
  ReactionRecord,
  ReactionAggregate,
  ReactionView,
  ReactionStoreV1,
  SetReactionResult,
  RemoveReactionResult,
} from "./types";

export {
  REACTION_TARGET_KINDS,
  REACTION_STORE_KEY,
  REACTION_STORE_SCHEMA_VERSION,
} from "./types";

export {
  REACTION_VOCABULARY,
  getActiveReactionVocabulary,
  getReactionDefinition,
  isValidReactionId,
} from "./vocabulary";

export {
  loadReactionStore,
  persistReactionStore,
  findReactionRecord,
  listReactionsForTarget,
  resetReactionStoreForTests,
  setReactionStoreForTests,
} from "./store";

export {
  canViewReactionCounts,
  canReactToTarget,
  defaultRunStoryVisibility,
  defaultDecisionVisibility,
  reactionVisibilityReason,
  type ReactionViewerContext,
} from "./visibility";

export {
  checkGlobalReactionRateLimit,
  checkTargetChangeRateLimit,
  REACTION_RATE_LIMITS,
} from "./rateLimit";

export {
  resolveReactorIdentity,
  resolveReactorIdentitySync,
  type ReactorIdentity,
} from "./identity";

export {
  buildReactionView,
  setContextualReaction,
  removeContextualReaction,
  reactionTargetFromRunStory,
  reactionTargetFromDecision,
} from "./service";

export {
  trackReactionSet,
  trackReactionRemoved,
  trackReactionViewed,
} from "./telemetry";

export { contextualReactionsEnabled } from "./flags";
