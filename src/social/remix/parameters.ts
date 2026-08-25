import type { RemixParameters, ChangedParameters } from "./types";
import { CHARACTER_GOALS } from "./types";

/** Hard bounds — creators cannot exceed these (no scripting). */
export const REMIX_PARAMETER_BOUNDS = {
  salary: { min: 10, max: 250, default: 40 },
  housingCost: { min: 0, max: 180, default: 25 },
  interestRate: { min: 0, max: 36, default: 8 },
  startingCash: { min: 0, max: 500, default: 50 },
  debt: { min: 0, max: 500, default: 0 },
  dependents: { min: 0, max: 6, default: 0 },
  eventProbabilityScale: { min: 0.25, max: 2, default: 1 },
} as const;

export const DEFAULT_REMIX_PARAMETERS: RemixParameters = {
  salary: REMIX_PARAMETER_BOUNDS.salary.default,
  housingCost: REMIX_PARAMETER_BOUNDS.housingCost.default,
  interestRate: REMIX_PARAMETER_BOUNDS.interestRate.default,
  startingCash: REMIX_PARAMETER_BOUNDS.startingCash.default,
  debt: REMIX_PARAMETER_BOUNDS.debt.default,
  dependents: REMIX_PARAMETER_BOUNDS.dependents.default,
  economicEnvironment: "normal",
  eventProbabilityScale: REMIX_PARAMETER_BOUNDS.eventProbabilityScale.default,
  characterGoal: "learn_budgeting",
  selectedExpenses: [
    { label: "Groceries", amount: 15, bucket: "needs" },
    { label: "Transit", amount: 10, bucket: "needs" },
  ],
  scenarioDifficulty: "normal",
};

export const REMIX_PARAMETER_LABELS: Record<keyof RemixParameters, string> = {
  salary: "Monthly salary",
  housingCost: "Housing cost",
  interestRate: "Interest rate (APR %)",
  startingCash: "Starting cash",
  debt: "Starting debt",
  dependents: "Dependents",
  economicEnvironment: "City / economic environment",
  eventProbabilityScale: "Event probability scale",
  characterGoal: "Character goal",
  selectedExpenses: "Selected expenses",
  scenarioDifficulty: "Scenario difficulty",
};

export function clampRemixNumber(
  key: keyof typeof REMIX_PARAMETER_BOUNDS,
  value: number,
): number {
  const { min, max } = REMIX_PARAMETER_BOUNDS[key];
  return Math.min(max, Math.max(min, value));
}

export function diffParameters(
  base: RemixParameters,
  next: RemixParameters,
): ChangedParameters {
  const changed: ChangedParameters = {};
  (Object.keys(base) as (keyof RemixParameters)[]).forEach((key) => {
    const a = base[key];
    const b = next[key];
    if (JSON.stringify(a) !== JSON.stringify(b)) {
      (changed as Record<string, unknown>)[key] = b;
    }
  });
  return changed;
}

export function isCharacterGoal(value: string): value is RemixParameters["characterGoal"] {
  return (CHARACTER_GOALS as readonly string[]).includes(value);
}
