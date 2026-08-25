import type { ScenarioDraft } from "../types";
import { runPublishGateCheck } from "./checks";
import {
  PUBLISH_GATE_CHECKS,
  type PublishGateCheckId,
  type ScenarioStatus,
  type ValidationFailure,
  type ValidationPipelineResult,
} from "./types";

export function runValidationPipeline(draft: ScenarioDraft): ValidationPipelineResult {
  const failures: ValidationFailure[] = [];
  const passed: PublishGateCheckId[] = [];

  for (const checkId of PUBLISH_GATE_CHECKS) {
    const checkFailures = runPublishGateCheck(checkId, draft);
    if (checkFailures.length > 0) {
      failures.push(...checkFailures);
    } else {
      passed.push(checkId);
    }
  }

  const playtestOnlyFailure =
    failures.length === 1 &&
    failures[0]?.checkId === "playtest_completed" &&
    passed.length === PUBLISH_GATE_CHECKS.length - 1;

  const allPassed = failures.length === 0;
  const status = resolveStatusAfterValidation({
    allPassed,
    playtestOnlyFailure,
    currentStatus: draft.publication?.status ?? "DRAFT",
  });

  const canSubmitForReview = allPassed;
  const canPublish = draft.publication?.status === "READY_FOR_REVIEW" && allPassed;

  return {
    status,
    failures,
    passed,
    canSubmitForReview,
    canPublish,
  };
}

function resolveStatusAfterValidation(opts: {
  allPassed: boolean;
  playtestOnlyFailure: boolean;
  currentStatus: ScenarioStatus;
}): ScenarioStatus {
  if (opts.allPassed) {
    return opts.currentStatus === "READY_FOR_REVIEW" ||
      opts.currentStatus === "PUBLISHED" ||
      opts.currentStatus === "REJECTED"
      ? opts.currentStatus
      : "DRAFT";
  }

  if (opts.playtestOnlyFailure) {
    return "PLAYTEST_REQUIRED";
  }

  if (
    opts.currentStatus === "PUBLISHED" ||
    opts.currentStatus === "ARCHIVED" ||
    opts.currentStatus === "REJECTED"
  ) {
    return opts.currentStatus;
  }

  return "DRAFT";
}

export function allPublishGatesPassed(passed: PublishGateCheckId[]): boolean {
  return PUBLISH_GATE_CHECKS.every((id) => passed.includes(id));
}
