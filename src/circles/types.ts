/**
 * Capital Circles — small social groups for playing and discussing Capital.
 * v1: local-first prototype. No open chat, public discovery, or creator economy.
 * Design: docs/architecture/CAPITAL_CIRCLES.md
 */

export const CIRCLE_KINDS = [
  "friends",
  "classroom",
  "family",
  "entrepreneurship_club",
  "investing_club",
  "creator_community",
] as const;

export type CircleKind = (typeof CIRCLE_KINDS)[number];

export const CIRCLE_ROLES = ["owner", "moderator", "member", "viewer"] as const;

export type CircleRole = (typeof CIRCLE_ROLES)[number];

/** Structured reactions only — no free-text chat. */
export const CIRCLE_REACTION_KINDS = [
  "insightful",
  "helpful",
  "curious",
  "caution",
  "celebrate",
  "learned_something",
] as const;

export type CircleReactionKind = (typeof CIRCLE_REACTION_KINDS)[number];

export type CircleMember = {
  id: string;
  name: string;
  role: CircleRole;
  joinedAt: string;
};

export type CircleSharedItemKind = "scenario_version" | "play_run";

export type CircleSharedItem = {
  id: string;
  kind: CircleSharedItemKind;
  versionId: string;
  creationId: string;
  playId?: string;
  runId?: string;
  title: string;
  sharedByMemberId: string;
  sharedByName: string;
  sharedAt: string;
  /** Optional short note — sanitized, not a chat message. */
  note?: string;
};

export type CircleReaction = {
  id: string;
  shareId: string;
  memberId: string;
  memberName: string;
  reaction: CircleReactionKind;
  at: string;
};

export type CapitalCircle = {
  code: string;
  name: string;
  kind: CircleKind;
  createdAt: string;
  ownerId: string;
  members: CircleMember[];
  sharedItems: CircleSharedItem[];
  reactions: CircleReaction[];
};

export const CIRCLES_INDEX_STORE_KEY = "capital_circles_index_v1";
export const CIRCLES_ACTIVE_STORE_KEY = "capital_circles_active_v1";
export const CIRCLES_SCHEMA_VERSION = 1 as const;

export type CirclesIndexStoreV1 = {
  schemaVersion: typeof CIRCLES_SCHEMA_VERSION;
  updatedAt: string;
  circles: Record<string, CapitalCircle>;
};

export type CreateCircleInput = {
  name: string;
  kind: CircleKind;
  ownerName: string;
};

export type JoinCircleInput = {
  code: string;
  memberName: string;
  role?: CircleRole;
};

export type ShareScenarioToCircleInput = {
  circleCode: string;
  memberId: string;
  versionId: string;
  creationId: string;
  title: string;
  note?: string;
};

export type SharePlayRunToCircleInput = {
  circleCode: string;
  memberId: string;
  playId: string;
  versionId: string;
  creationId: string;
  runId?: string;
  title: string;
  note?: string;
};

export type AddCircleReactionInput = {
  circleCode: string;
  memberId: string;
  shareId: string;
  reaction: CircleReactionKind;
};

export type CircleOperationResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; code: string; message: string };
