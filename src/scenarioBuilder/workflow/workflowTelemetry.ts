import { analytics } from "@/islands/analytics";
import type { ScenarioDraft } from "../types";
import type { ValidationPipelineResult } from "./types";

export async function trackScenarioValidation(
  draft: ScenarioDraft,
  pipeline: ValidationPipelineResult,
): Promise<void> {
  await analytics.track("scenario_validation_run", {
    draftId: draft.draftId,
    status: pipeline.status,
    failureCount: pipeline.failures.length,
    passedCount: pipeline.passed.length,
  });
}

export async function trackScenarioSubmittedForReview(draft: ScenarioDraft): Promise<void> {
  await analytics.track("scenario_submitted_for_review", {
    draftId: draft.draftId,
    templateId: draft.templateId,
  });
}

export async function trackScenarioPublished(draft: ScenarioDraft): Promise<void> {
  await analytics.track("scenario_published_manual", {
    draftId: draft.draftId,
    templateId: draft.templateId,
  });
}

export async function trackScenarioRejected(draft: ScenarioDraft, reason: string): Promise<void> {
  await analytics.track("scenario_rejected", {
    draftId: draft.draftId,
    reason: reason.slice(0, 120),
  });
}

export async function trackScenarioArchived(draft: ScenarioDraft): Promise<void> {
  await analytics.track("scenario_archived", {
    draftId: draft.draftId,
  });
}
