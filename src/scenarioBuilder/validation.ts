import type { ScenarioParameters } from "./parameters";
import {
  DEFAULT_SCENARIO_PARAMETERS,
  safeParseScenarioParameters,
} from "./parameters";
import { validatePrimitiveData } from "./primitives";
import { compileDraftToLevel } from "./compile";
import type {
  ScenarioDraft,
  ScenarioValidationIssue,
  ScenarioValidationResult,
} from "./types";

export function monthlyEconomics(params: ScenarioParameters): {
  monthlyOut: number;
  monthlyNet: number;
  monthlyInterest: number;
} {
  const selected = params.selectedExpenses.reduce((sum, e) => sum + e.amount, 0);
  const dependentCost = params.dependents * 8;
  const monthlyInterest = (params.debt * (params.interestRate / 100)) / 12;
  const monthlyOut = params.housingCost + selected + dependentCost + monthlyInterest;
  const monthlyNet = params.salary - monthlyOut;
  return { monthlyOut, monthlyNet, monthlyInterest };
}

function validateParameters(raw: unknown): {
  ok: true;
  parameters: ScenarioParameters;
} | {
  ok: false;
  issues: ScenarioValidationIssue[];
} {
  const parsed = safeParseScenarioParameters(raw);
  if (!parsed.success) {
    return {
      ok: false,
      issues: parsed.error.issues.map((issue) => ({
        field: "general",
        message: issue.message,
      })),
    };
  }

  const params = parsed.data;
  const issues: ScenarioValidationIssue[] = [];

  if (params.salary < params.housingCost) {
    issues.push({
      field: "housingCost",
      message: "Housing cost cannot exceed monthly salary.",
    });
  }

  const { monthlyOut, monthlyNet } = monthlyEconomics(params);

  if (monthlyNet < -80) {
    issues.push({
      field: "simulation",
      message: `Monthly costs ($${Math.round(monthlyOut)}) exceed salary by too much — adjust housing, expenses, or debt.`,
    });
  }

  if (params.startingCash + params.salary < params.debt * 0.05 && params.debt > 50) {
    issues.push({
      field: "debt",
      message: "Starting cash is too low relative to debt for a playable scenario.",
    });
  }

  const needsTotal = params.selectedExpenses
    .filter((e) => e.bucket === "needs")
    .reduce((s, e) => s + e.amount, 0);
  if (needsTotal <= 0) {
    issues.push({
      field: "selectedExpenses",
      message: "Include at least one needs expense.",
    });
  }

  if (params.dependents > 0 && params.salary < 20 + params.dependents * 10) {
    issues.push({
      field: "dependents",
      message: "Salary is too low for the number of dependents.",
    });
  }

  if (typeof raw === "object" && raw !== null) {
    const allowed = new Set(Object.keys(DEFAULT_SCENARIO_PARAMETERS));
    for (const key of Object.keys(raw as object)) {
      if (!allowed.has(key)) {
        issues.push({
          field: "general",
          message: `Unknown parameter "${key}" — bounded fields only, not scripts.`,
        });
      }
    }
  }

  if (issues.length > 0) {
    return { ok: false, issues };
  }

  return { ok: true, parameters: params };
}

/** Validate draft title, primitives, and economic parameters. */
export function validateScenarioDraft(draft: ScenarioDraft): ScenarioValidationResult {
  const issues: ScenarioValidationIssue[] = [];

  if (!draft.title.trim()) {
    issues.push({ field: "title", message: "Give your scenario a title." });
  } else if (draft.title.trim().length > 80) {
    issues.push({ field: "title", message: "Title must be 80 characters or fewer." });
  }

  if (draft.primitives.length < 2) {
    issues.push({
      field: "primitives",
      message: "Include at least two scenario primitives.",
    });
  }

  for (const primitive of draft.primitives) {
    const result = validatePrimitiveData(primitive);
    if (!result.ok) {
      issues.push({ field: "primitives", message: result.message });
    }
  }

  const paramResult = validateParameters(draft.parameters);
  if (!paramResult.ok) {
    issues.push(...paramResult.issues);
  }

  if (issues.length > 0) {
    return { ok: false, issues };
  }

  const level = compileDraftToLevel({ ...draft, parameters: paramResult.parameters });

  return {
    ok: true,
    draft: { ...draft, parameters: paramResult.parameters },
    level,
  };
}

export function validateDraftPatch(
  draft: ScenarioDraft,
  patch: Partial<Pick<ScenarioDraft, "title" | "description" | "characterName" | "parameters" | "primitives">>,
): { ok: true; draft: ScenarioDraft } | { ok: false; issues: ScenarioValidationIssue[] } {
  const next: ScenarioDraft = {
    ...draft,
    ...patch,
    parameters: patch.parameters ? { ...draft.parameters, ...patch.parameters } : draft.parameters,
    updatedAt: new Date().toISOString(),
  };

  if (patch.parameters) {
    const paramResult = validateParameters(next.parameters);
    if (!paramResult.ok) {
      return { ok: false, issues: paramResult.issues };
    }
    next.parameters = paramResult.parameters;
  }

  return { ok: true, draft: next };
}

export { validateParameters as validateScenarioParameters };
