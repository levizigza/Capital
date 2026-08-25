/**
 * Creator validation / playtest workflow — gates before public publishing.
 * Publishing is never automatic.
 */

export const SCENARIO_STATUSES = [
  "DRAFT",
  "VALIDATING",
  "PLAYTEST_REQUIRED",
  "READY_FOR_REVIEW",
  "PUBLISHED",
  "REJECTED",
  "ARCHIVED",
] as const;

export type ScenarioStatus = (typeof SCENARIO_STATUSES)[number];

/** Gates that must pass before submit-for-review / publish. */
export const PUBLISH_GATE_CHECKS = [
  "schema",
  "decisions_reachable",
  "references",
  "economic_bounds",
  "playtest_completed",
  "content_safety",
  "metadata",
] as const;

export type PublishGateCheckId = (typeof PUBLISH_GATE_CHECKS)[number];

export type ValidationFailure = {
  checkId: PublishGateCheckId;
  /** Human-readable explanation for creators. */
  message: string;
  field?: string;
};

export type ScenarioPublicationState = {
  status: ScenarioStatus;
  validationFailures: ValidationFailure[];
  validationPassed: PublishGateCheckId[];
  completedTestRuns: number;
  lastValidatedAt?: string;
  lastPlaytestAt?: string;
  submittedForReviewAt?: string;
  publishedAt?: string;
  rejectedAt?: string;
  rejectionReason?: string;
  archivedAt?: string;
};

export type ValidationPipelineResult = {
  status: ScenarioStatus;
  failures: ValidationFailure[];
  passed: PublishGateCheckId[];
  canSubmitForReview: boolean;
  canPublish: boolean;
};

export type WorkflowOperationResult =
  | { ok: true; draftId: string; publication: ScenarioPublicationState }
  | {
      ok: false;
      code:
        | "disabled"
        | "not_found"
        | "invalid_status"
        | "gates_failed"
        | "not_ready";
      message: string;
      failures?: ValidationFailure[];
    };

export const STATUS_LABELS: Record<ScenarioStatus, string> = {
  DRAFT: "Draft",
  VALIDATING: "Validating…",
  PLAYTEST_REQUIRED: "Playtest required",
  READY_FOR_REVIEW: "Ready for review",
  PUBLISHED: "Published",
  REJECTED: "Rejected",
  ARCHIVED: "Archived",
};

export const CHECK_LABELS: Record<PublishGateCheckId, string> = {
  schema: "Schema validation",
  decisions_reachable: "Required decisions reachable",
  references: "No broken references",
  economic_bounds: "Economic state stays supported",
  playtest_completed: "Creator completed a test run",
  content_safety: "Content safety",
  metadata: "Metadata complete",
};

export function createInitialPublicationState(): ScenarioPublicationState {
  return {
    status: "DRAFT",
    validationFailures: [],
    validationPassed: [],
    completedTestRuns: 0,
  };
}
