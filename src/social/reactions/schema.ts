import { z } from "zod";

import { REACTION_TARGET_KINDS } from "./types";
import { SOCIAL_VISIBILITIES } from "../types";

export const ReactionDefinitionSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  shortLabel: z.string().optional(),
  description: z.string().optional(),
  icon: z.string().optional(),
  order: z.number().int().nonnegative(),
  active: z.boolean(),
  telemetryTag: z.string().min(1),
});

export const ReactionTargetRefSchema = z.object({
  kind: z.enum(REACTION_TARGET_KINDS),
  targetId: z.string().min(1),
  runId: z.string().optional(),
  decisionId: z.string().optional(),
  ownerId: z.string().optional(),
  visibility: z.enum(SOCIAL_VISIBILITIES),
});

export const ReactionRecordSchema = z.object({
  targetKind: z.enum(REACTION_TARGET_KINDS),
  targetId: z.string().min(1),
  reactorId: z.string().min(1),
  reactionId: z.string().min(1),
  visibility: z.enum(SOCIAL_VISIBILITIES),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const ReactionStoreV1Schema = z.object({
  schemaVersion: z.literal(1),
  updatedAt: z.string(),
  reactions: z.array(ReactionRecordSchema),
  rateEvents: z.array(z.string()),
});

export function parseReactionStore(raw: unknown) {
  return ReactionStoreV1Schema.parse(raw);
}
