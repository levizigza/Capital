import { useMemo, useState } from "react";

import { GameButton } from "@/game-ui";
import type { RemixParameters, RemixValidationIssue } from "@/social/remix";
import {
  CHARACTER_GOALS,
  DEFAULT_REMIX_PARAMETERS,
  REMIX_PARAMETER_BOUNDS,
  REMIX_PARAMETER_LABELS,
  validateParameterPatch,
} from "@/social/remix";

type Props = {
  parameters: RemixParameters;
  mode: "modify" | "remix";
  onApply: (patch: Partial<RemixParameters>) => void;
  onCancel: () => void;
};

export function RemixParameterPanel({ parameters, mode, onApply, onCancel }: Props) {
  const [draft, setDraft] = useState<RemixParameters>(parameters);
  const [issues, setIssues] = useState<RemixValidationIssue[]>([]);

  const goalLabels: Record<(typeof CHARACTER_GOALS)[number], string> = useMemo(
    () => ({
      build_emergency_fund: "Build emergency fund",
      pay_off_debt: "Pay off debt",
      save_for_home: "Save for a home",
      grow_side_income: "Grow side income",
      support_dependents: "Support dependents",
      learn_budgeting: "Learn budgeting",
    }),
    [],
  );

  const submit = () => {
    const result = validateParameterPatch(parameters, draft);
    if (!result.ok) {
      setIssues(result.issues);
      return;
    }
    setIssues([]);
    onApply(result.parameters);
  };

  return (
    <div className="space-y-4" data-testid="remix-parameter-panel">
      <div>
        <h2 className="text-lg font-bold text-cyan-200">
          {mode === "remix" ? "Remix parameters" : "Modify parameters"}
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Adjust bounded scenario settings only — no scripts or custom code.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <NumberField
          label={REMIX_PARAMETER_LABELS.salary}
          value={draft.salary}
          min={REMIX_PARAMETER_BOUNDS.salary.min}
          max={REMIX_PARAMETER_BOUNDS.salary.max}
          onChange={(salary) => setDraft((d) => ({ ...d, salary }))}
        />
        <NumberField
          label={REMIX_PARAMETER_LABELS.housingCost}
          value={draft.housingCost}
          min={REMIX_PARAMETER_BOUNDS.housingCost.min}
          max={REMIX_PARAMETER_BOUNDS.housingCost.max}
          onChange={(housingCost) => setDraft((d) => ({ ...d, housingCost }))}
        />
        <NumberField
          label={REMIX_PARAMETER_LABELS.interestRate}
          value={draft.interestRate}
          min={REMIX_PARAMETER_BOUNDS.interestRate.min}
          max={REMIX_PARAMETER_BOUNDS.interestRate.max}
          step={0.5}
          onChange={(interestRate) => setDraft((d) => ({ ...d, interestRate }))}
        />
        <NumberField
          label={REMIX_PARAMETER_LABELS.startingCash}
          value={draft.startingCash}
          min={REMIX_PARAMETER_BOUNDS.startingCash.min}
          max={REMIX_PARAMETER_BOUNDS.startingCash.max}
          onChange={(startingCash) => setDraft((d) => ({ ...d, startingCash }))}
        />
        <NumberField
          label={REMIX_PARAMETER_LABELS.debt}
          value={draft.debt}
          min={REMIX_PARAMETER_BOUNDS.debt.min}
          max={REMIX_PARAMETER_BOUNDS.debt.max}
          onChange={(debt) => setDraft((d) => ({ ...d, debt }))}
        />
        <NumberField
          label={REMIX_PARAMETER_LABELS.dependents}
          value={draft.dependents}
          min={REMIX_PARAMETER_BOUNDS.dependents.min}
          max={REMIX_PARAMETER_BOUNDS.dependents.max}
          onChange={(dependents) => setDraft((d) => ({ ...d, dependents }))}
        />
        <label className="block text-sm">
          <span className="text-slate-300">{REMIX_PARAMETER_LABELS.economicEnvironment}</span>
          <select
            className="mt-1 w-full rounded-lg bg-slate-900 border border-slate-700 p-2"
            value={draft.economicEnvironment}
            onChange={(e) =>
              setDraft((d) => ({
                ...d,
                economicEnvironment: e.target.value as RemixParameters["economicEnvironment"],
              }))
            }
          >
            <option value="boom">Boom</option>
            <option value="normal">Normal</option>
            <option value="recession">Recession</option>
          </select>
        </label>
        <NumberField
          label={REMIX_PARAMETER_LABELS.eventProbabilityScale}
          value={draft.eventProbabilityScale}
          min={REMIX_PARAMETER_BOUNDS.eventProbabilityScale.min}
          max={REMIX_PARAMETER_BOUNDS.eventProbabilityScale.max}
          step={0.05}
          onChange={(eventProbabilityScale) => setDraft((d) => ({ ...d, eventProbabilityScale }))}
        />
        <label className="block text-sm md:col-span-2">
          <span className="text-slate-300">{REMIX_PARAMETER_LABELS.characterGoal}</span>
          <select
            className="mt-1 w-full rounded-lg bg-slate-900 border border-slate-700 p-2"
            value={draft.characterGoal}
            onChange={(e) =>
              setDraft((d) => ({
                ...d,
                characterGoal: e.target.value as RemixParameters["characterGoal"],
              }))
            }
          >
            {CHARACTER_GOALS.map((g) => (
              <option key={g} value={g}>
                {goalLabels[g]}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          <span className="text-slate-300">{REMIX_PARAMETER_LABELS.scenarioDifficulty}</span>
          <select
            className="mt-1 w-full rounded-lg bg-slate-900 border border-slate-700 p-2"
            value={draft.scenarioDifficulty}
            onChange={(e) =>
              setDraft((d) => ({
                ...d,
                scenarioDifficulty: e.target.value as RemixParameters["scenarioDifficulty"],
              }))
            }
          >
            <option value="easy">Easy</option>
            <option value="normal">Normal</option>
            <option value="hard">Hard</option>
          </select>
        </label>
      </div>

      {issues.length > 0 ? (
        <ul className="text-xs text-amber-300 space-y-1" role="alert">
          {issues.map((issue, i) => (
            <li key={`${issue.field}-${i}`}>{issue.message}</li>
          ))}
        </ul>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <GameButton variant="primary" onClick={submit} data-testid="remix-apply">
          {mode === "remix" ? "Create remix" : "Save modifications"}
        </GameButton>
        <GameButton variant="ghost" onClick={() => setDraft(DEFAULT_REMIX_PARAMETERS)}>
          Reset defaults
        </GameButton>
        <GameButton variant="outline" onClick={onCancel}>
          Cancel
        </GameButton>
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
