/**
 * Capital Social Object model — typed envelopes for future share / remix / discover.
 * No networking in this module; persistence is local-only until RemoteUserDb ships.
 *
 * Hierarchy (parent → child):
 *   Creator → Circle | World
 *   World → Scenario
 *   Scenario → Run
 *   Run → Decision
 *   Decision | Run | Scenario → Event
 */

export const SOCIAL_OBJECT_KINDS = [
  "creator",
  "circle",
  "world",
  "scenario",
  "run",
  "decision",
  "event",
] as const;

export type SocialObjectKind = (typeof SOCIAL_OBJECT_KINDS)[number];

export const SOCIAL_VISIBILITIES = [
  "private",
  "unlisted",
  "circle",
  "public",
] as const;

export type SocialVisibility = (typeof SOCIAL_VISIBILITIES)[number];

export const MODERATION_STATUSES = [
  "draft",
  "pending_review",
  "approved",
  "hidden",
  "rejected",
] as const;

export type ModerationStatus = (typeof MODERATION_STATUSES)[number];

/** Who may interact — stored now, enforced when sync ships. */
export type SocialPermissions = {
  canView: boolean;
  canEdit: boolean;
  canShare: boolean;
  canRemix: boolean;
  canDiscuss: boolean;
  canReact: boolean;
  canFollow: boolean;
  canSave: boolean;
};

export type SocialProvenanceSource =
  | "authored"
  | "imported"
  | "remixed"
  | "system"
  | "legacy";

export type SocialProvenance = {
  source: SocialProvenanceSource;
  contentHash?: string;
  originalCreatorId?: string;
  importNote?: string;
};

export type ParentRef = {
  id: string;
  kind: SocialObjectKind;
  /** Semantic role — e.g. contained_in, spawned_from, member_of */
  role?: string;
};

export type RemixSource = {
  parentObjectId: string;
  parentKind: SocialObjectKind;
  /** Ordered ancestor ids, oldest first (excluding self) */
  remixChain: string[];
  forkedAt: string;
};

export type ShareMetadata = {
  shareable: boolean;
  title?: string;
  description?: string;
  thumbnailRef?: string;
  shareCount: number;
  lastSharedAt?: string;
};

export type ModerationState = {
  status: ModerationStatus;
  reviewedAt?: string;
  reviewedBy?: string;
  reason?: string;
};

/** Link back to pre-social Capital artifacts without breaking them. */
export type LegacyRef = {
  system:
    | "vibe_level"
    | "decision_timeline"
    | "family_room"
    | "scenario_event"
    | "island_definition"
    | "harbor_scar";
  id: string;
};

/** Common envelope — every social object carries these fields. */
export type SocialObjectEnvelope = {
  id: string;
  kind: SocialObjectKind;
  ownerId: string;
  visibility: SocialVisibility;
  createdAt: string;
  updatedAt: string;
  version: number;
  provenance: SocialProvenance;
  parents: ParentRef[];
  permissions: SocialPermissions;
  share: ShareMetadata;
  moderation: ModerationState;
  remixSource?: RemixSource;
  legacyRef?: LegacyRef;
};

export type CreatorBody = {
  displayName: string;
  characterBase?: string;
  avatarEmoji?: string;
};

export type CircleBody = {
  name: string;
  inviteCode?: string;
  memberIds: string[];
  pinnedObjectIds: string[];
};

export type WorldBody = {
  islandId?: string;
  name: string;
  description?: string;
  themeId?: string;
};

export type ScenarioBody = {
  title: string;
  description?: string;
  deckId?: string;
  scenarioEventId?: string;
  template?: string;
  tags: string[];
};

export type RunBody = {
  success?: boolean;
  score?: number;
  startedAt: string;
  completedAt?: string;
  islandId?: string;
  questId?: string;
  minigameId?: string;
};

export type DecisionBody = {
  chosenLabel: string;
  chosenIndex: number;
  alternatives: string[];
  eventTitle?: string;
  explanation?: string;
  stateDiff?: string;
};

export type EventBody = {
  eventId?: string;
  eventTitle: string;
  deckId?: string;
  economicKind?: "scenario" | "ledger" | "board_deal" | "dialogue";
};

export type CreatorObject = SocialObjectEnvelope & { kind: "creator"; body: CreatorBody };
export type CircleObject = SocialObjectEnvelope & { kind: "circle"; body: CircleBody };
export type WorldObject = SocialObjectEnvelope & { kind: "world"; body: WorldBody };
export type ScenarioObject = SocialObjectEnvelope & { kind: "scenario"; body: ScenarioBody };
export type RunObject = SocialObjectEnvelope & { kind: "run"; body: RunBody };
export type DecisionObject = SocialObjectEnvelope & { kind: "decision"; body: DecisionBody };
export type EventObject = SocialObjectEnvelope & { kind: "event"; body: EventBody };

export type SocialObject =
  | CreatorObject
  | CircleObject
  | WorldObject
  | ScenarioObject
  | RunObject
  | DecisionObject
  | EventObject;

/** Persisted store shape — versioned for migrations. */
export type SocialObjectStoreV1 = {
  schemaVersion: 1;
  updatedAt: string;
  /** Primary creator for this device (local owner root) */
  deviceCreatorId?: string;
  objects: Record<string, SocialObject>;
};

export type SocialObjectStore = SocialObjectStoreV1;

export const SOCIAL_STORE_SCHEMA_VERSION = 1 as const;
export const SOCIAL_STORE_KEY = "capital_social_objects_v1";
