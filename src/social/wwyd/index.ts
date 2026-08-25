export type {
  WwydOption,
  WwydKnownInformation,
  WwydComparison,
  WwydStateTransition,
  WwydChallenge,
  WwydStoreV1,
  WwydAnswerResult,
} from "./types";

export {
  WWYD_STORE_KEY,
  WWYD_STORE_SCHEMA_VERSION,
  MAX_WWYD_CHALLENGES,
} from "./types";

export {
  buildOptionLabels,
  isEligibleDecisionEntry,
  pickEligibleEntry,
  entryIndexForTimestamp,
  isTimelineEligibleForWwyd,
} from "./eligibility";

export {
  buildKnownInformation,
  buildComparison,
  buildSituation,
} from "./comparison";

export {
  generateWwydChallenge,
  generateWwydChallengeFromTimeline,
  stableDecisionId,
} from "./generator";

export {
  loadWwydStore,
  getWwydChallengeById,
  getWwydChallengeByDecisionId,
  resetWwydStoreForTests,
} from "./store";

export {
  createOrGetWwydChallenge,
  openWwydChallenge,
  answerWwydChallenge,
} from "./service";

export {
  trackChallengeCreated,
  trackChallengeOpened,
  trackChallengeAnswered,
  trackChoiceMatch,
  trackChoiceDivergence,
} from "./telemetry";

export { wwydEnabled } from "./flags";
