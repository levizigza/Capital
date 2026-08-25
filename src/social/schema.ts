import { z } from "zod";

import { SOCIAL_OBJECT_KINDS, SOCIAL_VISIBILITIES, MODERATION_STATUSES } from "./types";

const isoDate = z
  .string()
  .max(40)
  .refine((s) => !Number.isNaN(Date.parse(s)), "Invalid ISO date");

export const SocialObjectKindSchema = z.enum(SOCIAL_OBJECT_KINDS);
export const SocialVisibilitySchema = z.enum(SOCIAL_VISIBILITIES);
export const ModerationStatusSchema = z.enum(MODERATION_STATUSES);

export const SocialPermissionsSchema = z
  .object({
    canView: z.boolean(),
    canEdit: z.boolean(),
    canShare: z.boolean(),
    canRemix: z.boolean(),
    canDiscuss: z.boolean(),
    canReact: z.boolean(),
    canFollow: z.boolean(),
    canSave: z.boolean(),
  })
  .strict();

export const SocialProvenanceSchema = z
  .object({
    source: z.enum(["authored", "imported", "remixed", "system", "legacy"]),
    contentHash: z.string().min(8).max(64).optional(),
    originalCreatorId: z.string().min(1).max(128).optional(),
    importNote: z.string().max(500).optional(),
  })
  .strict();

export const ParentRefSchema = z
  .object({
    id: z.string().min(1).max(128),
    kind: SocialObjectKindSchema,
    role: z.string().min(1).max(64).optional(),
  })
  .strict();

export const RemixSourceSchema = z
  .object({
    parentObjectId: z.string().min(1).max(128),
    parentKind: SocialObjectKindSchema,
    remixChain: z.array(z.string().min(1).max(128)).max(32),
    forkedAt: isoDate,
  })
  .strict();

export const ShareMetadataSchema = z
  .object({
    shareable: z.boolean(),
    title: z.string().max(120).optional(),
    description: z.string().max(500).optional(),
    thumbnailRef: z.string().max(256).optional(),
    shareCount: z.number().int().min(0).max(1_000_000),
    lastSharedAt: isoDate.optional(),
  })
  .strict();

export const ModerationStateSchema = z
  .object({
    status: ModerationStatusSchema,
    reviewedAt: isoDate.optional(),
    reviewedBy: z.string().max(128).optional(),
    reason: z.string().max(500).optional(),
  })
  .strict();

export const LegacyRefSchema = z
  .object({
    system: z.enum([
      "vibe_level",
      "decision_timeline",
      "family_room",
      "scenario_event",
      "island_definition",
      "harbor_scar",
    ]),
    id: z.string().min(1).max(128),
  })
  .strict();

const envelopeFields = {
  id: z.string().min(1).max(128),
  ownerId: z.string().min(1).max(128),
  visibility: SocialVisibilitySchema,
  createdAt: isoDate,
  updatedAt: isoDate,
  version: z.number().int().min(1).max(9999),
  provenance: SocialProvenanceSchema,
  parents: z.array(ParentRefSchema).max(8),
  permissions: SocialPermissionsSchema,
  share: ShareMetadataSchema,
  moderation: ModerationStateSchema,
  remixSource: RemixSourceSchema.optional(),
  legacyRef: LegacyRefSchema.optional(),
};

export const CreatorBodySchema = z
  .object({
    displayName: z.string().min(1).max(64),
    characterBase: z.string().max(64).optional(),
    avatarEmoji: z.string().max(8).optional(),
  })
  .strict();

export const CircleBodySchema = z
  .object({
    name: z.string().min(1).max(80),
    inviteCode: z.string().regex(/^[A-Z0-9]{6}$/).optional(),
    memberIds: z.array(z.string().min(1).max(128)).max(32),
    pinnedObjectIds: z.array(z.string().min(1).max(128)).max(30),
  })
  .strict();

export const WorldBodySchema = z
  .object({
    islandId: z.string().min(1).max(128).optional(),
    name: z.string().min(1).max(120),
    description: z.string().max(500).optional(),
    themeId: z.string().max(64).optional(),
  })
  .strict();

export const ScenarioBodySchema = z
  .object({
    title: z.string().min(1).max(120),
    description: z.string().max(500).optional(),
    deckId: z.string().max(128).optional(),
    scenarioEventId: z.string().max(128).optional(),
    template: z.string().max(64).optional(),
    tags: z.array(z.string().max(40)).max(20),
  })
  .strict();

export const RunBodySchema = z
  .object({
    success: z.boolean().optional(),
    score: z.number().optional(),
    startedAt: isoDate,
    completedAt: isoDate.optional(),
    islandId: z.string().max(128).optional(),
    questId: z.string().max(128).optional(),
    minigameId: z.string().max(128).optional(),
  })
  .strict();

export const DecisionBodySchema = z
  .object({
    chosenLabel: z.string().min(1).max(200),
    chosenIndex: z.number().int().min(0).max(32),
    alternatives: z.array(z.string().max(200)).max(8),
    eventTitle: z.string().max(200).optional(),
    explanation: z.string().max(1000).optional(),
    stateDiff: z.string().max(500).optional(),
  })
  .strict();

export const EventBodySchema = z
  .object({
    eventId: z.string().max(128).optional(),
    eventTitle: z.string().min(1).max(200),
    deckId: z.string().max(128).optional(),
    economicKind: z.enum(["scenario", "ledger", "board_deal", "dialogue"]).optional(),
  })
  .strict();

export const CreatorObjectSchema = z
  .object({ ...envelopeFields, kind: z.literal("creator"), body: CreatorBodySchema })
  .strict();

export const CircleObjectSchema = z
  .object({ ...envelopeFields, kind: z.literal("circle"), body: CircleBodySchema })
  .strict();

export const WorldObjectSchema = z
  .object({ ...envelopeFields, kind: z.literal("world"), body: WorldBodySchema })
  .strict();

export const ScenarioObjectSchema = z
  .object({ ...envelopeFields, kind: z.literal("scenario"), body: ScenarioBodySchema })
  .strict();

export const RunObjectSchema = z
  .object({ ...envelopeFields, kind: z.literal("run"), body: RunBodySchema })
  .strict();

export const DecisionObjectSchema = z
  .object({ ...envelopeFields, kind: z.literal("decision"), body: DecisionBodySchema })
  .strict();

export const EventObjectSchema = z
  .object({ ...envelopeFields, kind: z.literal("event"), body: EventBodySchema })
  .strict();

export const SocialObjectSchema = z.discriminatedUnion("kind", [
  CreatorObjectSchema,
  CircleObjectSchema,
  WorldObjectSchema,
  ScenarioObjectSchema,
  RunObjectSchema,
  DecisionObjectSchema,
  EventObjectSchema,
]);

export const SocialObjectStoreV1Schema = z
  .object({
    schemaVersion: z.literal(1),
    updatedAt: isoDate,
    deviceCreatorId: z.string().min(1).max(128).optional(),
    objects: z.record(SocialObjectSchema),
  })
  .strict();

export type SocialObjectParsed = z.infer<typeof SocialObjectSchema>;
export type SocialObjectStoreParsed = z.infer<typeof SocialObjectStoreV1Schema>;

export function parseSocialObject(raw: unknown): SocialObjectParsed {
  return SocialObjectSchema.parse(raw);
}

export function parseSocialObjectStore(raw: unknown): SocialObjectStoreParsed {
  return SocialObjectStoreV1Schema.parse(raw);
}

export function safeParseSocialObject(
  raw: unknown,
): { success: true; data: SocialObjectParsed } | { success: false; error: z.ZodError } {
  const result = SocialObjectSchema.safeParse(raw);
  return result.success ? { success: true, data: result.data } : { success: false, error: result.error };
}
