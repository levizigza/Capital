import type { RemixScenarioRecord } from "./types";
import { DEFAULT_REMIX_PARAMETERS } from "./parameters";
import { markScenarioApproved, upsertRemixRecord } from "./store";

/** Built-in approved scenarios — always remixable when Remix Mode is on. */
export const STARTER_REMIX_SCENARIOS: Omit<
  RemixScenarioRecord,
  "createdAt" | "updatedAt"
>[] = [
  {
    scenarioId: "starter_harbor_budget",
    ownerId: "cr_capital_studio",
    ownerName: "Capital Studio",
    title: "Harbor Budget Basics",
    levelId: "starter_harbor_budget_level",
    approved: true,
    lineage: {
      originalScenarioId: "starter_harbor_budget",
      originalCreatorId: "cr_capital_studio",
      originalCreatorName: "Capital Studio",
      originalScenarioTitle: "Harbor Budget Basics",
      remixDepth: 0,
      version: 1,
      changedParameters: {},
      creatorTier: "modify",
    },
    parameters: {
      ...DEFAULT_REMIX_PARAMETERS,
      salary: 45,
      housingCost: 22,
      characterGoal: "learn_budgeting",
      selectedExpenses: [
        { label: "Groceries", amount: 12, bucket: "needs" },
        { label: "Bus pass", amount: 8, bucket: "needs" },
        { label: "Streaming", amount: 6, bucket: "wants" },
      ],
    },
  },
  {
    scenarioId: "starter_debt_recovery",
    ownerId: "cr_capital_studio",
    ownerName: "Capital Studio",
    title: "Debt Recovery Sprint",
    levelId: "starter_debt_recovery_level",
    approved: true,
    lineage: {
      originalScenarioId: "starter_debt_recovery",
      originalCreatorId: "cr_capital_studio",
      originalCreatorName: "Capital Studio",
      originalScenarioTitle: "Debt Recovery Sprint",
      remixDepth: 0,
      version: 1,
      changedParameters: {},
      creatorTier: "modify",
    },
    parameters: {
      ...DEFAULT_REMIX_PARAMETERS,
      salary: 38,
      housingCost: 20,
      debt: 120,
      interestRate: 18,
      characterGoal: "pay_off_debt",
      scenarioDifficulty: "hard",
      selectedExpenses: [
        { label: "Rent share", amount: 20, bucket: "needs" },
        { label: "Minimum payment", amount: 15, bucket: "needs" },
      ],
    },
  },
];

export function ensureStarterRemixScenarios(): void {
  const now = new Date().toISOString();
  for (const starter of STARTER_REMIX_SCENARIOS) {
    markScenarioApproved(starter.scenarioId);
    upsertRemixRecord({
      ...starter,
      createdAt: now,
      updatedAt: now,
    });
  }
}

export function listApprovedStarterScenarios(): RemixScenarioRecord[] {
  ensureStarterRemixScenarios();
  return STARTER_REMIX_SCENARIOS.map((s) => ({
    ...s,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }));
}
