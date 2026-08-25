import { useState } from "react";

import { GameButton } from "@/game-ui";
import {
  CHECK_LABELS,
  PUBLISH_GATE_CHECKS,
  STATUS_LABELS,
  allPublishGatesPassed,
  publishScenarioManual,
  runScenarioValidation,
  submitScenarioForReview,
  type ScenarioPublicationState,
  type ValidationFailure,
} from "@/scenarioBuilder/workflow";
import {
  createEditDraftFromVersion,
  formatRemixAttributionLine,
  getPublishedVersion,
} from "@/scenarioBuilder";

type Props = {
  draftId: string;
  ownerId: string;
  ownerName: string;
  publication: ScenarioPublicationState;
  publishedVersionId?: string;
  locked?: boolean;
  onPublicationChange: (publication: ScenarioPublicationState) => void;
  onEditNewDraft?: (draftId: string) => void;
  onValidate?: () => void;
};

export function ScenarioPublicationPanel({
  draftId,
  ownerId,
  ownerName,
  publication,
  publishedVersionId,
  locked,
  onPublicationChange,
  onEditNewDraft,
  onValidate,
}: Props) {
  const [changeSummary, setChangeSummary] = useState("Initial publish");
  const publishedVersion = publishedVersionId ? getPublishedVersion(publishedVersionId) : null;

  const runValidation = () => {
    const result = runScenarioValidation(draftId);
    if (result.ok) {
      onPublicationChange(result.publication);
      onValidate?.();
    }
  };

  const submitReview = () => {
    const result = submitScenarioForReview(draftId);
    if (result.ok) {
      onPublicationChange(result.publication);
    }
  };

  const publish = () => {
    const result = publishScenarioManual(draftId, changeSummary.trim() || "Initial publish");
    if (result.ok) {
      onPublicationChange(result.publication);
      onValidate?.();
    }
  };

  const startEditDraft = () => {
    if (!publishedVersionId) return;
    const result = createEditDraftFromVersion(publishedVersionId, ownerId, ownerName);
    if (result.ok) {
      onEditNewDraft?.(result.data.draftId);
    }
  };

  const gatesReady = allPublishGatesPassed(publication.validationPassed);
  const canSubmit =
    gatesReady &&
    publication.status !== "READY_FOR_REVIEW" &&
    publication.status !== "PUBLISHED" &&
    publication.status !== "ARCHIVED";
  const canPublish = publication.status === "READY_FOR_REVIEW" && gatesReady && !locked;

  return (
    <div
      className="rounded-lg border border-slate-700 bg-slate-900/50 p-4 space-y-4"
      data-testid="scenario-publication-panel"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-bold text-emerald-200">Publication workflow</h3>
          <p className="text-xs text-slate-400 mt-1">
            Validate, playtest, submit for review, then publish manually. Versions are immutable.
          </p>
        </div>
        <StatusBadge status={publication.status} />
      </div>

      {publishedVersion ? (
        <div className="text-xs text-violet-200 space-y-1 rounded border border-violet-800/40 p-2">
          <div>
            Published version: <span className="font-mono">{publishedVersion.versionId}</span> (v
            {publishedVersion.versionNumber})
          </div>
          <div>Creation: {publishedVersion.creationId}</div>
          {publishedVersion.parentVersionId ? (
            <div>Parent: {publishedVersion.parentVersionId}</div>
          ) : null}
          {formatRemixAttributionLine(publishedVersion) ? (
            <div>{formatRemixAttributionLine(publishedVersion)}</div>
          ) : null}
        </div>
      ) : null}

      <GateChecklist publication={publication} failures={publication.validationFailures} />

      {publication.validationFailures.length > 0 ? (
        <ul className="text-xs text-amber-200 space-y-1" role="alert">
          {publication.validationFailures.map((f, i) => (
            <li key={`${f.checkId}-${i}`}>
              <span className="text-amber-400">{CHECK_LABELS[f.checkId]}:</span> {f.message}
            </li>
          ))}
        </ul>
      ) : null}

      {publication.status === "REJECTED" && publication.rejectionReason ? (
        <p className="text-xs text-rose-300">Rejected: {publication.rejectionReason}</p>
      ) : null}

      {!locked ? (
        <label className="block text-xs">
          <span className="text-slate-400">Change summary (version note)</span>
          <input
            className="mt-1 w-full rounded bg-slate-900 border border-slate-700 p-2"
            value={changeSummary}
            onChange={(e) => setChangeSummary(e.target.value)}
            placeholder="What changed in this version?"
          />
        </label>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <GameButton
          variant="secondary"
          size="sm"
          data-testid="scenario-validate"
          onClick={runValidation}
          disabled={publication.status === "PUBLISHED" || publication.status === "ARCHIVED" || locked}
        >
          Run validation
        </GameButton>
        <GameButton
          variant="primary"
          size="sm"
          data-testid="scenario-submit-review"
          onClick={submitReview}
          disabled={!canSubmit || locked}
        >
          Submit for review
        </GameButton>
        <GameButton
          variant="outline"
          size="sm"
          data-testid="scenario-publish-manual"
          onClick={publish}
          disabled={!canPublish}
        >
          Publish (manual)
        </GameButton>
        {locked && publishedVersionId ? (
          <GameButton
            variant="secondary"
            size="sm"
            data-testid="scenario-edit-new-draft"
            onClick={startEditDraft}
          >
            Edit (new draft)
          </GameButton>
        ) : null}
      </div>

      <p className="text-[10px] text-slate-500">
        Test runs: {publication.completedTestRuns}
        {publication.lastValidatedAt ? ` · Last validated ${new Date(publication.lastValidatedAt).toLocaleString()}` : ""}
      </p>
    </div>
  );
}

function StatusBadge({ status }: { status: ScenarioPublicationState["status"] }) {
  const colors: Record<ScenarioPublicationState["status"], string> = {
    DRAFT: "bg-slate-700 text-slate-200",
    VALIDATING: "bg-blue-900 text-blue-200",
    PLAYTEST_REQUIRED: "bg-amber-900 text-amber-200",
    READY_FOR_REVIEW: "bg-emerald-900 text-emerald-200",
    PUBLISHED: "bg-violet-900 text-violet-200",
    REJECTED: "bg-rose-900 text-rose-200",
    ARCHIVED: "bg-slate-800 text-slate-400",
  };
  return (
    <span className={`text-xs px-2 py-1 rounded font-semibold ${colors[status]}`}>
      {STATUS_LABELS[status]}
    </span>
  );
}

function GateChecklist({
  publication,
  failures,
}: {
  publication: ScenarioPublicationState;
  failures: ValidationFailure[];
}) {
  const failedIds = new Set(failures.map((f) => f.checkId));

  return (
    <ul className="text-xs space-y-1">
      {PUBLISH_GATE_CHECKS.map((checkId) => {
        const passed = publication.validationPassed.includes(checkId);
        const failed = failedIds.has(checkId);
        const playtestPending = checkId === "playtest_completed" && publication.completedTestRuns < 1;
        const icon = passed ? "✓" : failed || playtestPending ? "○" : "·";
        const tone = passed ? "text-emerald-300" : failed ? "text-amber-300" : "text-slate-500";
        return (
          <li key={checkId} className={tone}>
            {icon} {CHECK_LABELS[checkId]}
          </li>
        );
      })}
    </ul>
  );
}
