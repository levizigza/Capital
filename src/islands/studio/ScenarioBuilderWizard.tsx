import { useMemo, useState } from "react";

import { GameButton, GamePanel, GameTabs } from "@/game-ui";
import { useInputAction } from "@/input";
import { VibeLevelPreview } from "@/islands/studio/VibeLevelPreview";
import type { VibeLevel } from "@/islands/studio/levelSchema";
import {
  CHARACTER_GOALS,
  REMIX_PARAMETER_BOUNDS,
  REMIX_PARAMETER_LABELS,
  type ScenarioParameters,
} from "@/scenarioBuilder";
import {
  WIZARD_STEPS,
  advanceWizardStep,
  canUseBlankCanvas,
  createScenarioDraft,
  draftSummaryLines,
  getGuidedTemplates,
  getScenarioTemplate,
  monthlyEconomics,
  runScenarioPlaytest,
  summarizePrimitives,
  updateScenarioDraft,
  updateScenarioParameters,
  getScenarioDraft,
  type ScenarioDraft,
  type ScenarioTemplateId,
  type ScenarioValidationIssue,
  type WizardStep,
} from "@/scenarioBuilder";
import { createInitialPublicationState } from "@/scenarioBuilder/workflow";
import { ScenarioPublicationPanel } from "./ScenarioPublicationPanel";

export type ScenarioBuilderWizardProps = {
  ownerId: string;
  ownerName: string;
  onClose: () => void;
};

const STEP_LABELS: Record<WizardStep, string> = {
  template: "Pick story",
  character: "Character",
  economics: "Money basics",
  expenses: "Expenses",
  review: "Review",
  playtest: "Playtest",
};

const GOAL_LABELS: Record<(typeof CHARACTER_GOALS)[number], string> = {
  build_emergency_fund: "Build emergency fund",
  pay_off_debt: "Pay off debt",
  save_for_home: "Save for a home",
  grow_side_income: "Grow side income",
  support_dependents: "Support dependents",
  learn_budgeting: "Learn budgeting",
};

export function ScenarioBuilderWizard({ ownerId, ownerName, onClose }: ScenarioBuilderWizardProps) {
  const [draft, setDraft] = useState<ScenarioDraft | null>(null);
  const [issues, setIssues] = useState<ScenarioValidationIssue[]>([]);
  const [status, setStatus] = useState<string | null>(null);
  const [playLevel, setPlayLevel] = useState<VibeLevel | null>(null);
  const blankUnlocked = canUseBlankCanvas();

  useInputAction("cancel", onClose);

  const step = draft?.step ?? "template";
  const tabs = WIZARD_STEPS.map((id) => ({
    id,
    label: STEP_LABELS[id],
    icon: id === "playtest" ? "▶️" : undefined,
  }));

  const economics = useMemo(() => {
    if (!draft) return null;
    return monthlyEconomics(draft.parameters);
  }, [draft]);

  const startTemplate = (templateId: ScenarioTemplateId) => {
    const result = createScenarioDraft({ ownerId, ownerName, templateId });
    if (!result.ok) {
      setStatus(result.message);
      return;
    }
    setDraft(result.draft);
    setIssues([]);
    setStatus(`Started "${result.draft.title}" — about ${getScenarioTemplate(templateId)?.estimatedMinutes ?? 5} min to playtest.`);
    const next = advanceWizardStep(result.draft.draftId, "character");
    if (next.ok) setDraft(next.draft);
  };

  const goToStep = (nextStep: WizardStep) => {
    if (!draft) return;
    const result = advanceWizardStep(draft.draftId, nextStep);
    if (result.ok) {
      setDraft(result.draft);
      setIssues([]);
    }
  };

  const patchDraft = (patch: Parameters<typeof updateScenarioDraft>[1]) => {
    if (!draft) return false;
    const result = updateScenarioDraft(draft.draftId, patch);
    if (!result.ok) {
      setIssues(result.issues ?? []);
      setStatus(result.message);
      return false;
    }
    setDraft(result.draft);
    setIssues([]);
    return true;
  };

  const patchParameters = (patch: Partial<ScenarioParameters>) => {
    if (!draft) return false;
    const result = updateScenarioParameters(draft.draftId, patch);
    if (!result.ok) {
      setIssues(result.issues ?? []);
      setStatus(result.message);
      return false;
    }
    setDraft(result.draft);
    setIssues([]);
    return true;
  };

  const startPlaytest = () => {
    if (!draft) return;
    const result = runScenarioPlaytest(draft.draftId);
    if (!result.ok) {
      setIssues(result.issues);
      setStatus("Fix validation issues before playtesting.");
      return;
    }
    setPlayLevel(result.level);
    setDraft({ ...result.draft, step: "playtest" });
    setStatus(
      `Playtest complete (${result.draft.publication?.completedTestRuns ?? 1} run(s)) — run validation to update publication status.`,
    );
  };

  return (
    <div className="min-h-dvh bg-slate-950 text-slate-100 p-4" data-testid="scenario-builder-wizard">
      <div className="mx-auto max-w-6xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-black flex items-center gap-2">
              🧩 Scenario Builder
              <span className="text-xs font-normal px-2 py-0.5 rounded bg-emerald-700">Guided</span>
            </h1>
            <p className="text-sm text-slate-400">
              Low floor · high ceiling · wide walls — reusable economic primitives, no scripting.
            </p>
          </div>
          <GameButton variant="outline" size="sm" onClick={onClose}>
            Back to Hub
          </GameButton>
        </div>

        {status ? (
          <div className="rounded-lg bg-emerald-900/40 border border-emerald-500/40 px-3 py-2 text-sm">{status}</div>
        ) : null}

        {issues.length > 0 ? (
          <ul className="rounded-lg border border-amber-500/40 bg-amber-950/40 px-3 py-2 text-xs text-amber-200 space-y-1" role="alert">
            {issues.map((issue, i) => (
              <li key={`${issue.field}-${i}`}>{issue.message}</li>
            ))}
          </ul>
        ) : null}

        {draft ? (
          <GameTabs
            tabs={tabs}
            activeId={step}
            onChange={(id) => goToStep(id as WizardStep)}
          />
        ) : null}

        {!draft ? (
          <div className="space-y-4">
            <GamePanel title="Guided templates — pick one to start">
              <p className="text-sm text-slate-400 mb-3">
                Most creators finish a playable scenario in under 5 minutes. Blank canvas unlocks after one guided build.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {getGuidedTemplates().map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    data-testid={`template-${t.id}`}
                    onClick={() => startTemplate(t.id)}
                    className="text-left rounded-lg border border-slate-700 hover:border-emerald-500/60 p-4 transition"
                  >
                    <div className="font-bold text-lg">
                      {t.icon} {t.title}
                    </div>
                    <div className="text-xs text-emerald-300 mt-1">{t.tagline}</div>
                    <p className="text-sm text-slate-400 mt-2">{t.storyHook}</p>
                    <div className="text-[10px] text-slate-500 mt-2">
                      ~{t.estimatedMinutes} min · {summarizePrimitives(t.primitives)}
                    </div>
                  </button>
                ))}
              </div>
            </GamePanel>

            <GamePanel title="Blank canvas">
              <p className="text-sm text-slate-400 mb-3">
                Compose from primitives yourself — available after you complete one guided scenario.
              </p>
              <GameButton
                variant="secondary"
                disabled={!blankUnlocked}
                data-testid="template-blank_canvas"
                onClick={() => startTemplate("blank_canvas")}
              >
                {blankUnlocked ? "Start blank canvas" : "Complete a guided build to unlock"}
              </GameButton>
            </GamePanel>
          </div>
        ) : null}

        {draft && step === "character" ? (
          <GamePanel title="Meet your character">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <label className="block text-sm">
                <span className="text-slate-300">Scenario title</span>
                <input
                  className="mt-1 w-full rounded-lg bg-slate-900 border border-slate-700 p-2"
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  onBlur={() => patchDraft({ title: draft.title })}
                />
              </label>
              <label className="block text-sm">
                <span className="text-slate-300">Character name</span>
                <input
                  className="mt-1 w-full rounded-lg bg-slate-900 border border-slate-700 p-2"
                  value={draft.characterName}
                  onChange={(e) => setDraft({ ...draft, characterName: e.target.value })}
                  onBlur={() => patchDraft({ characterName: draft.characterName })}
                />
              </label>
              <label className="block text-sm">
                <span className="text-slate-300">{REMIX_PARAMETER_LABELS.dependents}</span>
                <input
                  type="number"
                  min={REMIX_PARAMETER_BOUNDS.dependents.min}
                  max={REMIX_PARAMETER_BOUNDS.dependents.max}
                  className="mt-1 w-full rounded-lg bg-slate-900 border border-slate-700 p-2"
                  value={draft.parameters.dependents}
                  onChange={(e) =>
                    patchParameters({ dependents: Number(e.target.value) })
                  }
                />
              </label>
              <label className="block text-sm">
                <span className="text-slate-300">{REMIX_PARAMETER_LABELS.characterGoal}</span>
                <select
                  className="mt-1 w-full rounded-lg bg-slate-900 border border-slate-700 p-2"
                  value={draft.parameters.characterGoal}
                  onChange={(e) =>
                    patchParameters({
                      characterGoal: e.target.value as ScenarioParameters["characterGoal"],
                    })
                  }
                >
                  {CHARACTER_GOALS.map((g) => (
                    <option key={g} value={g}>
                      {GOAL_LABELS[g]}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="mt-4 flex gap-2">
              <GameButton variant="primary" onClick={() => goToStep("economics")}>
                Next: Money basics
              </GameButton>
            </div>
          </GamePanel>
        ) : null}

        {draft && step === "economics" ? (
          <GamePanel title="Money basics">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <NumberField
                label={REMIX_PARAMETER_LABELS.salary}
                value={draft.parameters.salary}
                min={REMIX_PARAMETER_BOUNDS.salary.min}
                max={REMIX_PARAMETER_BOUNDS.salary.max}
                onChange={(salary) => patchParameters({ salary })}
              />
              <NumberField
                label={REMIX_PARAMETER_LABELS.housingCost}
                value={draft.parameters.housingCost}
                min={REMIX_PARAMETER_BOUNDS.housingCost.min}
                max={REMIX_PARAMETER_BOUNDS.housingCost.max}
                onChange={(housingCost) => patchParameters({ housingCost })}
              />
              <NumberField
                label={REMIX_PARAMETER_LABELS.startingCash}
                value={draft.parameters.startingCash}
                min={REMIX_PARAMETER_BOUNDS.startingCash.min}
                max={REMIX_PARAMETER_BOUNDS.startingCash.max}
                onChange={(startingCash) => patchParameters({ startingCash })}
              />
              <NumberField
                label={REMIX_PARAMETER_LABELS.debt}
                value={draft.parameters.debt}
                min={REMIX_PARAMETER_BOUNDS.debt.min}
                max={REMIX_PARAMETER_BOUNDS.debt.max}
                onChange={(debt) => patchParameters({ debt })}
              />
              <NumberField
                label={REMIX_PARAMETER_LABELS.interestRate}
                value={draft.parameters.interestRate}
                min={REMIX_PARAMETER_BOUNDS.interestRate.min}
                max={REMIX_PARAMETER_BOUNDS.interestRate.max}
                step={0.5}
                onChange={(interestRate) => patchParameters({ interestRate })}
              />
              <label className="block text-sm">
                <span className="text-slate-300">{REMIX_PARAMETER_LABELS.economicEnvironment}</span>
                <select
                  className="mt-1 w-full rounded-lg bg-slate-900 border border-slate-700 p-2"
                  value={draft.parameters.economicEnvironment}
                  onChange={(e) =>
                    patchParameters({
                      economicEnvironment: e.target.value as ScenarioParameters["economicEnvironment"],
                    })
                  }
                >
                  <option value="boom">Boom</option>
                  <option value="normal">Normal</option>
                  <option value="recession">Recession</option>
                </select>
              </label>
            </div>
            {economics ? (
              <p className="text-xs text-slate-400 mt-3">
                Estimated monthly net:{" "}
                <span className={economics.monthlyNet >= 0 ? "text-emerald-300" : "text-amber-300"}>
                  ${Math.round(economics.monthlyNet)}
                </span>{" "}
                (costs ${Math.round(economics.monthlyOut)})
              </p>
            ) : null}
            <div className="mt-4 flex gap-2">
              <GameButton variant="outline" onClick={() => goToStep("character")}>
                Back
              </GameButton>
              <GameButton variant="primary" onClick={() => goToStep("expenses")}>
                Next: Expenses
              </GameButton>
            </div>
          </GamePanel>
        ) : null}

        {draft && step === "expenses" ? (
          <GamePanel title="Expenses & events">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
              <NumberField
                label={REMIX_PARAMETER_LABELS.eventProbabilityScale}
                value={draft.parameters.eventProbabilityScale}
                min={REMIX_PARAMETER_BOUNDS.eventProbabilityScale.min}
                max={REMIX_PARAMETER_BOUNDS.eventProbabilityScale.max}
                step={0.05}
                onChange={(eventProbabilityScale) => patchParameters({ eventProbabilityScale })}
              />
              <label className="block text-sm">
                <span className="text-slate-300">{REMIX_PARAMETER_LABELS.scenarioDifficulty}</span>
                <select
                  className="mt-1 w-full rounded-lg bg-slate-900 border border-slate-700 p-2"
                  value={draft.parameters.scenarioDifficulty}
                  onChange={(e) =>
                    patchParameters({
                      scenarioDifficulty: e.target.value as ScenarioParameters["scenarioDifficulty"],
                    })
                  }
                >
                  <option value="easy">Easy</option>
                  <option value="normal">Normal</option>
                  <option value="hard">Hard</option>
                </select>
              </label>
            </div>
            <ExpenseEditor
              expenses={draft.parameters.selectedExpenses}
              onChange={(selectedExpenses) => patchParameters({ selectedExpenses })}
            />
            <div className="mt-4 flex gap-2">
              <GameButton variant="outline" onClick={() => goToStep("economics")}>
                Back
              </GameButton>
              <GameButton variant="primary" onClick={() => goToStep("review")}>
                Next: Review
              </GameButton>
            </div>
          </GamePanel>
        ) : null}

        {draft && step === "review" ? (
          <GamePanel title="Review your scenario">
            <div className="rounded-lg border border-slate-700 p-4 space-y-2">
              <div className="text-xl font-bold">
                {draft.icon} {draft.title}
              </div>
              <p className="text-sm text-slate-400">{draft.description}</p>
              <ul className="text-sm text-slate-300 space-y-1">
                {draftSummaryLines(draft).map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
              <p className="text-xs text-slate-500">{summarizePrimitives(draft.primitives)}</p>
            </div>

            <ScenarioPublicationPanel
              draftId={draft.draftId}
              ownerId={ownerId}
              ownerName={ownerName}
              publication={draft.publication ?? createInitialPublicationState()}
              publishedVersionId={draft.provenance?.publishedVersionId}
              locked={draft.provenance?.locked}
              onPublicationChange={(publication) =>
                setDraft((d) => (d ? { ...d, publication } : d))
              }
              onEditNewDraft={(newDraftId) => {
                const refreshed = getScenarioDraft(newDraftId);
                if (refreshed) {
                  setDraft(refreshed);
                  setPlayLevel(null);
                  setStatus("New draft created from published version — edits never mutate history.");
                }
              }}
              onValidate={() => {
                const refreshed = getScenarioDraft(draft.draftId);
                if (refreshed) setDraft(refreshed);
              }}
            />

            <p className="text-xs text-slate-400 mt-3">
              Complete validation gates and a playtest before submitting for review. Publishing requires a separate manual step.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <GameButton variant="outline" onClick={() => goToStep("expenses")}>
                Back
              </GameButton>
              <GameButton variant="primary" data-testid="scenario-playtest" onClick={startPlaytest}>
                Run playtest
              </GameButton>
            </div>
          </GamePanel>
        ) : null}

        {draft && step === "playtest" && playLevel ? (
          <div className="space-y-3">
            <GamePanel title="Local playtest">
              <p className="text-sm text-slate-400 mb-2">
                Your scenario compiled to a budget-split playtest. Publishing stays off — save locally in this session only.
              </p>
              <GameButton variant="outline" size="sm" onClick={() => goToStep("review")}>
                Back to review
              </GameButton>
            </GamePanel>
            <VibeLevelPreview level={playLevel} onClose={() => goToStep("review")} />
          </div>
        ) : null}
      </div>
    </div>
  );
}

function NumberField({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block text-sm">
      <span className="text-slate-300">{label}</span>
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-1 w-full rounded-lg bg-slate-900 border border-slate-700 p-2"
      />
      <span className="text-[10px] text-slate-500">
        {min}–{max}
      </span>
    </label>
  );
}

function ExpenseEditor({
  expenses,
  onChange,
}: {
  expenses: ScenarioParameters["selectedExpenses"];
  onChange: (expenses: ScenarioParameters["selectedExpenses"]) => void;
}) {
  const update = (index: number, patch: Partial<(typeof expenses)[number]>) => {
    const next = expenses.map((e, i) => (i === index ? { ...e, ...patch } : e));
    onChange(next);
  };

  const add = () => {
    if (expenses.length >= 12) return;
    onChange([...expenses, { label: "New expense", amount: 5, bucket: "needs" }]);
  };

  const remove = (index: number) => {
    if (expenses.length <= 1) return;
    onChange(expenses.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-2">
      {expenses.map((expense, index) => (
        <div key={`${expense.label}-${index}`} className="flex flex-wrap gap-2 items-end">
          <label className="text-sm flex-1 min-w-[120px]">
            <span className="text-slate-400">Label</span>
            <input
              className="mt-1 w-full rounded bg-slate-900 border border-slate-700 p-2"
              value={expense.label}
              onChange={(e) => update(index, { label: e.target.value })}
            />
          </label>
          <label className="text-sm w-24">
            <span className="text-slate-400">Amount</span>
            <input
              type="number"
              min={0}
              max={180}
              className="mt-1 w-full rounded bg-slate-900 border border-slate-700 p-2"
              value={expense.amount}
              onChange={(e) => update(index, { amount: Number(e.target.value) })}
            />
          </label>
          <label className="text-sm w-28">
            <span className="text-slate-400">Bucket</span>
            <select
              className="mt-1 w-full rounded bg-slate-900 border border-slate-700 p-2"
              value={expense.bucket}
              onChange={(e) =>
                update(index, { bucket: e.target.value as (typeof expense)["bucket"] })
              }
            >
              <option value="needs">Needs</option>
              <option value="wants">Wants</option>
              <option value="savings">Savings</option>
            </select>
          </label>
          <GameButton variant="ghost" size="sm" onClick={() => remove(index)}>
            Remove
          </GameButton>
        </div>
      ))}
      <GameButton variant="secondary" size="sm" onClick={add} disabled={expenses.length >= 12}>
        Add expense
      </GameButton>
    </div>
  );
}
