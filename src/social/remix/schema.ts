import { z } from "zod";

import { CHARACTER_GOALS } from "./types";
import { REMIX_PARAMETER_BOUNDS } from "./parameters";

export const RemixExpenseSchema = z.object({
  label: z.string().min(1).max(80),
  amount: z.number().min(0).max(500),
  bucket: z.enum(["needs", "wants", "savings"]),
});

export const RemixParametersSchema = z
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
      .int()
      .min(REMIX_PARAMETER_BOUNDS.dependents.min)
      .max(REMIX_PARAMETER_BOUNDS.dependents.max),
    economicEnvironment: z.enum(["boom", "normal", "recession"]),
    eventProbabilityScale: z
      .number()
      .min(REMIX_PARAMETER_BOUNDS.eventProbabilityScale.min)
      .max(REMIX_PARAMETER_BOUNDS.eventProbabilityScale.max),
    characterGoal: z.enum(CHARACTER_GOALS),
    selectedExpenses: z.array(RemixExpenseSchema).min(1).max(12),
    scenarioDifficulty: z.enum(["easy", "normal", "hard"]),
  })
  .strict();

export const ChangedParametersSchema = RemixParametersSchema.partial().strict();

export const RemixLineageSchema = z
  .object({
    originalScenarioId: z.string().min(1),
    originalCreatorId: z.string().min(1),
    originalCreatorName: z.string().min(1).max(80),
    originalScenarioTitle: z.string().min(1).max(120),
    remixDepth: z.number().int().min(0).max(32),
    version: z.number().int().min(1).max(9999),
    changedParameters: ChangedParametersSchema,
    creatorTier: z.enum(["modify", "remix"]),
  })
  .strict();

export const RemixScenarioRecordSchema = z
  .object({
    scenarioId: z.string().min(1),
    ownerId: z.string().min(1),
    ownerName: z.string().min(1).max(80),
    title: z.string().min(1).max(120),
    lineage: RemixLineageSchema,
    parameters: RemixParametersSchema,
    levelId: z.string().min(1),
    socialScenarioId: z.string().optional(),
    approved: z.boolean(),
    createdAt: z.string(),
    updatedAt: z.string(),
  })
  .strict();

export const RemixStoreV1Schema = z.object({
  schemaVersion: z.literal(1),
  updatedAt: z.string(),
  records: z.array(RemixScenarioRecordSchema),
  approvedOriginalIds: z.array(z.string()),
});

export function parseRemixParameters(raw: unknown) {
  return RemixParametersSchema.parse(raw);
}

export function safeParseRemixParameters(raw: unknown) {
  return RemixParametersSchema.safeParse(raw);
}
