import { z } from "zod";

export const WwydOptionSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
});

export const WwydKnownInformationSchema = z.object({
  contextLine: z.string(),
  stateLines: z.array(z.string()),
  note: z.string().optional(),
});

export const WwydStateTransitionSchema = z.object({
  money: z.object({ before: z.number(), after: z.number() }).optional(),
  debt: z.object({ before: z.number(), after: z.number() }).optional(),
  score: z.object({ before: z.number(), after: z.number() }).optional(),
});

export const WwydComparisonSchema = z.object({
  originalPathSummary: z.string(),
  stateTransition: WwydStateTransitionSchema.optional(),
  reasoningLines: z.array(z.string()),
  alternatePathsNote: z.string(),
  divergenceNote: z.string().optional(),
});

export const WwydChallengeSchema = z.object({
  id: z.string().min(1),
  runId: z.string().min(1),
  decisionId: z.string().min(1),
  timelineId: z.string().min(1),
  entryTimestamp: z.string(),
  entryIndex: z.number().int().nonnegative(),
  situation: z.string(),
  options: z.array(WwydOptionSchema).min(2),
  knownInformation: WwydKnownInformationSchema,
  originalOptionId: z.string().min(1),
  originalChoiceLabel: z.string().min(1),
  comparison: WwydComparisonSchema,
  createdAt: z.string(),
  openedAt: z.string().optional(),
  answeredAt: z.string().optional(),
  responderOptionId: z.string().optional(),
  revealedAt: z.string().optional(),
});

export const WwydStoreV1Schema = z.object({
  schemaVersion: z.literal(1),
  updatedAt: z.string(),
  challenges: z.array(WwydChallengeSchema),
  createdKeys: z.array(z.string()),
});

export function parseWwydStore(raw: unknown) {
  return WwydStoreV1Schema.parse(raw);
}
