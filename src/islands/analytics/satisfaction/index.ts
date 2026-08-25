export {
  SATISFACTION_EVENT_NAMES,
  SATISFACTION_SIGNAL_DIMENSIONS,
  SATISFACTION_PAYLOAD_ALLOWLIST,
  SATISFACTION_PRIMARY_METRICS,
  ESI_COMPONENT_WEIGHTS,
} from "./types";
export type {
  SatisfactionEventName,
  SatisfactionSignalDimension,
  SatisfactionPrimaryMetricId,
  EducationalSatisfactionSnapshot,
} from "./types";

export {
  analyzeEducationalSatisfaction,
  analyzeEducationalSatisfactionBySegment,
  isHighDurationLowSatisfaction,
  satisfactionWithTransferContext,
} from "./metrics";

export {
  trackDecisionComprehensionConfirmed,
  trackCausalLinkAcknowledged,
  trackAlternateStrategyAttempted,
  trackStrategyVariantSelected,
  trackDecisionChanged,
  trackDecisionTime,
  trackVoluntaryScenarioReturn,
  trackReasoningExplained,
  trackStrategyImprovementDiscovered,
} from "./track";
