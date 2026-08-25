import { scenarioBuilderEnabled } from "../flags";
import { getScenarioDraft, upsertScenarioDraft } from "../store";
import { runValidationPipeline, allPublishGatesPassed } from "./pipeline";
import {
  createInitialPublicationState,
  type ScenarioPublicationState,
  type ValidationPipelineResult,
  type WorkflowOperationResult,
} from "./types";
import {
  trackScenarioArchived,
  trackScenarioPublished,
  trackScenarioRejected,
  trackScenarioSubmittedForReview,
  trackScenarioValidation,
} from "./workflowTelemetry";
import { publishScenarioVersion } from "../provenance/service";

function assertEnabled(): WorkflowOperationResult | null {
  if (!scenarioBuilderEnabled()) {
    return { ok: false, code: "disabled", message: "Scenario Builder is not enabled." };
  }
  return null;
}

function withPublication(draft: ReturnType<typeof getScenarioDraft>, publication: ScenarioPublicationState) {
  if (!draft) return null;
  return upsertScenarioDraft({ ...draft, publication });
}

/** Run the full validation pipeline and update draft status + human-readable failures. */
export function runScenarioValidation(draftId: string): WorkflowOperationResult & {
  pipeline?: ValidationPipelineResult;
} {
  const disabled = assertEnabled();
  if (disabled) return disabled;

  const draft = getScenarioDraft(draftId);
  if (!draft) {
    return { ok: false, code: "not_found", message: "Scenario draft not found." };
  }

  if (draft.publication?.status === "PUBLISHED" || draft.publication?.status === "ARCHIVED") {
    return {
      ok: false,
      code: "invalid_status",
      message: `Cannot validate a scenario in ${draft.publication.status} status.`,
    };
  }

  const validating = withPublication(draft, {
    ...(draft.publication ?? createInitialPublicationState()),
    status: "VALIDATING",
  });
  if (!validating) {
    return { ok: false, code: "not_found", message: "Scenario draft not found." };
  }

  const pipeline = runValidationPipeline(validating);
  const now = new Date().toISOString();

  const publication: ScenarioPublicationState = {
    ...(validating.publication ?? createInitialPublicationState()),
    status: pipeline.status,
    validationFailures: pipeline.failures,
    validationPassed: pipeline.passed,
    lastValidatedAt: now,
    submittedForReviewAt:
      pipeline.status === "READY_FOR_REVIEW" ? validating.publication?.submittedForReviewAt : undefined,
  };

  const saved = withPublication(validating, publication);
  if (!saved) {
    return { ok: false, code: "not_found", message: "Scenario draft not found." };
  }

  void trackScenarioValidation(saved, pipeline);

  return {
    ok: true,
    draftId,
    publication,
    pipeline,
  };
}

/** Record a completed creator playtest run (gate 5). */
export function recordCreatorPlaytestRun(draftId: string): WorkflowOperationResult {
  const disabled = assertEnabled();
  if (disabled) return disabled;

  const draft = getScenarioDraft(draftId);
  if (!draft) {
    return { ok: false, code: "not_found", message: "Scenario draft not found." };
  }

  const publication: ScenarioPublicationState = {
    ...(draft.publication ?? createInitialPublicationState()),
    completedTestRuns: (draft.publication?.completedTestRuns ?? 0) + 1,
    lastPlaytestAt: new Date().toISOString(),
    status:
      draft.publication?.status === "READY_FOR_REVIEW" || draft.publication?.status === "PUBLISHED"
        ? draft.publication.status
        : "DRAFT",
  };

  const saved = withPublication(draft, publication);
  if (!saved) {
    return { ok: false, code: "not_found", message: "Scenario draft not found." };
  }

  return { ok: true, draftId, publication: saved.publication! };
}

/** Submit for review — manual; does not publish. Requires all gates. */
export function submitScenarioForReview(draftId: string): WorkflowOperationResult {
  const disabled = assertEnabled();
  if (disabled) return disabled;

  const draft = getScenarioDraft(draftId);
  if (!draft) {
    return { ok: false, code: "not_found", message: "Scenario draft not found." };
  }

  const pipeline = runValidationPipeline(draft);
  if (!allPublishGatesPassed(pipeline.passed)) {
    return {
      ok: false,
      code: "gates_failed",
      message: "Fix all validation issues and complete a playtest before submitting for review.",
      failures: pipeline.failures,
    };
  }

  const now = new Date().toISOString();
  const publication: ScenarioPublicationState = {
    ...(draft.publication ?? createInitialPublicationState()),
    status: "READY_FOR_REVIEW",
    validationFailures: [],
    validationPassed: pipeline.passed,
    lastValidatedAt: now,
    submittedForReviewAt: now,
  };

  const saved = withPublication(draft, publication);
  if (!saved) {
    return { ok: false, code: "not_found", message: "Scenario draft not found." };
  }

  void trackScenarioSubmittedForReview(saved);

  return { ok: true, draftId, publication };
}

/**
 * Publish scenario — explicit manual action only.
 * Never automatic; requires READY_FOR_REVIEW and passing gates.
 */
export function publishScenarioManual(
  draftId: string,
  changeSummary = "Initial publish",
): WorkflowOperationResult & { versionId?: string } {
  const disabled = assertEnabled();
  if (disabled) return disabled;

  const draft = getScenarioDraft(draftId);
  if (!draft) {
    return { ok: false, code: "not_found", message: "Scenario draft not found." };
  }

  if (draft.publication?.status !== "READY_FOR_REVIEW") {
    return {
      ok: false,
      code: "not_ready",
      message: "Submit for review first — publishing is not automatic.",
    };
  }

  const pipeline = runValidationPipeline(draft);
  if (!allPublishGatesPassed(pipeline.passed)) {
    return {
      ok: false,
      code: "gates_failed",
      message: "Validation no longer passes — fix issues before publishing.",
      failures: pipeline.failures,
    };
  }

  const published = publishScenarioVersion({
    draftId,
    changeSummary,
    visibility: "public",
    moderationStatus: "approved",
  });

  if (!published.ok) {
    return {
      ok: false,
      code: published.code === "not_found" ? "not_found" : "invalid_status",
      message: published.message,
    };
  }

  const updated = getScenarioDraft(draftId);
  if (!updated?.publication) {
    return { ok: false, code: "not_found", message: "Scenario draft not found." };
  }

  void trackScenarioPublished(updated);

  return {
    ok: true,
    draftId,
    publication: updated.publication,
    versionId: published.version.versionId,
  };
}

export function rejectScenario(draftId: string, reason: string): WorkflowOperationResult {
  const draft = getScenarioDraft(draftId);
  if (!draft) {
    return { ok: false, code: "not_found", message: "Scenario draft not found." };
  }

  const publication: ScenarioPublicationState = {
    ...(draft.publication ?? createInitialPublicationState()),
    status: "REJECTED",
    rejectedAt: new Date().toISOString(),
    rejectionReason: reason.trim() || "Did not meet review standards.",
    submittedForReviewAt: undefined,
  };

  const saved = withPublication(draft, publication);
  if (!saved) {
    return { ok: false, code: "not_found", message: "Scenario draft not found." };
  }

  void trackScenarioRejected(saved, reason);

  return { ok: true, draftId, publication };
}

export function archiveScenario(draftId: string): WorkflowOperationResult {
  const draft = getScenarioDraft(draftId);
  if (!draft) {
    return { ok: false, code: "not_found", message: "Scenario draft not found." };
  }

  const publication: ScenarioPublicationState = {
    ...(draft.publication ?? createInitialPublicationState()),
    status: "ARCHIVED",
    archivedAt: new Date().toISOString(),
  };

  const saved = withPublication(draft, publication);
  if (!saved) {
    return { ok: false, code: "not_found", message: "Scenario draft not found." };
  }

  void trackScenarioArchived(saved);

  return { ok: true, draftId, publication };
}

/** Reset publication workflow when creator edits content after review. */
export function invalidatePublicationOnEdit(draftId: string): void {
  const draft = getScenarioDraft(draftId);
  if (!draft?.publication) return;

  if (draft.publication?.status === "PUBLISHED" || draft.publication?.status === "ARCHIVED") {
    return;
  }

  if (draft.provenance?.locked) {
    return;
  }

  withPublication(draft, {
    ...draft.publication,
    status: "DRAFT",
    validationFailures: [],
    validationPassed: [],
    submittedForReviewAt: undefined,
  });
}

export { runValidationPipeline, allPublishGatesPassed };
