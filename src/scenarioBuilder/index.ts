export type {
  ScenarioDraft,
  ScenarioTemplateId,
  GuidedTemplateId,
  WizardStep,
  ScenarioPrimitive,
  PrimitiveKind,
  ScenarioTemplate,
  ScenarioValidationIssue,
  PlaytestResult,
  DraftProvenance,
} from "./types";

export {
  PRIMITIVE_KINDS,
  SCENARIO_TEMPLATE_IDS,
  GUIDED_TEMPLATE_IDS,
  WIZARD_STEPS,
} from "./types";

export type { ScenarioParameters, ScenarioExpense, CharacterGoal } from "./parameters";
export {
  CHARACTER_GOALS,
  DEFAULT_SCENARIO_PARAMETERS,
  SCENARIO_PARAMETER_LABELS,
  REMIX_PARAMETER_BOUNDS,
  REMIX_PARAMETER_LABELS,
} from "./parameters";

export {
  PRIMITIVE_KIND_LABELS,
  summarizePrimitives,
  createPrimitive,
  validatePrimitiveData,
} from "./primitives";

export {
  SCENARIO_TEMPLATES,
  getScenarioTemplate,
  getGuidedTemplates,
  isGuidedTemplateId,
} from "./templates";

export {
  createScenarioDraft,
  updateScenarioDraft,
  updateScenarioParameters,
  advanceWizardStep,
  runScenarioPlaytest,
  finalizeScenarioDraft,
  canUseBlankCanvas,
  draftSummaryLines,
  compileDraftToLevel,
  monthlyEconomics,
  validateScenarioDraft,
} from "./service";

export {
  loadScenarioBuilderStore,
  hasCompletedGuidedBuild,
  listScenarioDrafts,
  getScenarioDraft,
  deleteScenarioDraft,
} from "./store";

export {
  SCENARIO_STATUSES,
  PUBLISH_GATE_CHECKS,
  STATUS_LABELS,
  CHECK_LABELS,
  createInitialPublicationState,
  runScenarioValidation,
  recordCreatorPlaytestRun,
  submitScenarioForReview,
  publishScenarioManual,
  rejectScenario,
  archiveScenario,
  runValidationPipeline,
  allPublishGatesPassed,
  type ScenarioStatus,
  type ScenarioPublicationState,
  type ValidationFailure,
  type PublishGateCheckId,
} from "./workflow";

export type {
  ScenarioPublishedVersion,
  ScenarioPlayRecord,
  DraftProvenance,
  ScenarioVisibility,
  ModerationStatus,
} from "./types";

export {
  publishScenarioVersion,
  createEditDraftFromVersion,
  createRemixDraftFromVersion,
  recordScenarioPlay,
  resolveVersionForRun,
  getPlayedVersionLabel,
  isDraftEditable,
  getPublishedVersion,
  getLatestPublishedVersion,
  listVersionsForCreation,
  getPlaysForVersion,
  getPlayRecord,
  resolvePlayByRunId,
  tryMutatePublishedVersion,
  formatRemixAttributionLine,
  formatVersionLabel,
  buildAncestryChain,
} from "./provenance";

export { scenarioBuilderEnabled } from "./flags";

export {
  trackScenarioBuilderStarted,
  trackScenarioBuilderStep,
  trackScenarioBuilderPlaytest,
  trackScenarioBuilderCompleted,
} from "./telemetry";
