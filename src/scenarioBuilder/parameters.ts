import { z } from "zod";

import type { EconomyPhase } from "@/islands/economy";

export const CHARACTER_GOALS = [
  "build_emergency_fund",
  "pay_off_debt",
  "save_for_home",
  "grow_side_income",
  "support_dependents",
  "learn_budgeting",
] as const;

export type CharacterGoal = (typeof CHARACTER_GOALS)[number];

export type ScenarioExpense = {
  label: string;
  amount: number;
  bucket: "needs" | "wants" | "savings";
};

/** Bounded scenario parameters — same shape as Remix Mode for future merge. */
export type ScenarioParameters = {
  salary: number;
  housingCost: number;
  interestRate: number;
  startingCash: number;
  debt: number;
  dependents: number;
  economicEnvironment: EconomyPhase;
  eventProbabilityScale: number;
  characterGoal: CharacterGoal;
  selectedExpenses: ScenarioExpense[];
  scenarioDifficulty: "easy" | "normal" | "hard";
};

export const REMIX_PARAMETER_BOUNDS = {
  salary: { min: 10, max: 250, default: 40 },
  housingCost: { min: 0, max: 180, default: 25 },
  interestRate: { min: 0, max: 36, default: 8 },
  startingCash: { min: 0, max: 500, default: 50 },
  debt: { min: 0, max: 500, default: 0 },
  dependents: { min: 0, max: 6, default: 0 },
  eventProbabilityScale: { min: 0.25, max: 2, default: 1 },
} as const;

export const DEFAULT_SCENARIO_PARAMETERS: ScenarioParameters = {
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

export const SCENARIO_PARAMETER_LABELS: Record<keyof ScenarioParameters, string> = {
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

/** Alias for UI parity with Remix Mode labels. */
export const REMIX_PARAMETER_LABELS = SCENARIO_PARAMETER_LABELS;

const ExpenseSchema = z.object({
  label: z.string().min(1).max(40),
  amount: z.number().min(0).max(180),
  bucket: z.enum(["needs", "wants", "savings"]),
});

export const ScenarioParametersSchema = z
  .object({
    salary: z.number().min(REMIX_PARAMETER_BOUNDS.salary.min).max(REMIX_PARAMETER_BOUNDS.salary.max),
    housingCost: z
      .number()
      .min(REMIX_PARAMETER_BOUNDS.housingCost.min)
      .max(REMIX_PARAMETER_BOUNDS.housingCost.max),
    interestRate: z
      .number()
      .min(REMIX_PARAMETER_BOUNDS.interestRate.min)
      .max(REMIX_PARAMETER_BOUNDS.interestRate.max),
    startingCash: z
      .number()
      .min(REMIX_PARAMETER_BOUNDS.startingCash.min)
      .max(REMIX_PARAMETER_BOUNDS.startingCash.max),
    debt: z.number().min(REMIX_PARAMETER_BOUNDS.debt.min).max(REMIX_PARAMETER_BOUNDS.debt.max),
    dependents: z
      .number()
      .min(REMIX_PARAMETER_BOUNDS.dependents.min)
      .max(REMIX_PARAMETER_BOUNDS.dependents.max),
    economicEnvironment: z.enum(["boom", "normal", "recession"]),
    eventProbabilityScale: z
      .number()
      .min(REMIX_PARAMETER_BOUNDS.eventProbabilityScale.min)
      .max(REMIX_PARAMETER_BOUNDS.eventProbabilityScale.max),
    characterGoal: z.enum(CHARACTER_GOALS),
    selectedExpenses: z.array(ExpenseSchema).min(1).max(12),
    scenarioDifficulty: z.enum(["easy", "normal", "hard"]),
  })
  .strict();

export function safeParseScenarioParameters(raw: unknown) {
  return ScenarioParametersSchema.safeParse(raw);
}
