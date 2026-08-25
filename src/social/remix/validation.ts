import type { RemixParameters, RemixValidationIssue, RemixValidationResult } from "./types";
import { DEFAULT_REMIX_PARAMETERS, REMIX_PARAMETER_BOUNDS } from "./parameters";
import { safeParseRemixParameters } from "./schema";

function monthlyExpenseTotal(params: RemixParameters): number {
  const selected = params.selectedExpenses.reduce((sum, e) => sum + e.amount, 0);
  const dependentCost = params.dependents * 8;
  return params.housingCost + selected + dependentCost;
}

function monthlyInterestCost(params: RemixParameters): number {
  return (params.debt * (params.interestRate / 100)) / 12;
}

/** Validate remix parameters and simulation sanity — no invalid economics. */
export function validateRemixParameters(
  raw: unknown,
  base: RemixParameters = DEFAULT_REMIX_PARAMETERS,
): RemixValidationResult {
  const parsed = safeParseRemixParameters(raw);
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
  const issues: RemixValidationIssue[] = [];

  if (params.salary < params.housingCost) {
    issues.push({
      field: "housingCost",
      message: "Housing cost cannot exceed monthly salary.",
    });
  }

  const monthlyOut = monthlyExpenseTotal(params) + monthlyInterestCost(params);
  const monthlyNet = params.salary - monthlyOut;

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

  // Reject unknown keys / scripting attempts
  if (typeof raw === "object" && raw !== null) {
    const allowed = new Set(Object.keys(DEFAULT_REMIX_PARAMETERS));
    for (const key of Object.keys(raw as object)) {
      if (!allowed.has(key)) {
        issues.push({
          field: "general",
          message: `Unknown parameter "${key}" — remix allows bounded fields only, not scripts.`,
        });
      }
    }
  }

  if (issues.length > 0) {
    return { ok: false, issues };
  }

  return { ok: true, parameters: { ...base, ...params } };
}

export function validateParameterPatch(
  current: RemixParameters,
  patch: Partial<RemixParameters>,
): RemixValidationResult {
  return validateRemixParameters({ ...current, ...patch }, current);
}

export { REMIX_PARAMETER_BOUNDS };
