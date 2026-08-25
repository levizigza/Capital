/**
 * Contextual reactions — async social signals on shared Decisions and Run Stories.
 * No comments, DMs, chat, or voice. One reaction per user per target.
 */

import type { SocialVisibility } from "../types";

export const REACTION_TARGET_KINDS = ["run_story", "decision"] as const;
export type ReactionTargetKind = (typeof REACTION_TARGET_KINDS)[number];

/** Configurable reaction vocabulary entry — evolve via domain data, not UI strings. */
export type ReactionDefinition = {
  id: string;
  label: string;
  shortLabel?: string;
  description?: string;
  icon?: string;
  /** Stable display order — counts render in this order (no popularity ranking). */
  order: number;
  active: boolean;
  telemetryTag: string;
};

export type ReactionTargetRef = {
  kind: ReactionTargetKind;
  targetId: string;
  runId?: string;
  decisionId?: string;
  ownerId?: string;
  visibility: SocialVisibility;
};

export type ReactionRecord = {
  targetKind: ReactionTargetKind;
  targetId: string;
  reactorId: string;
  reactionId: string;
  /** Visibility of the target when the reaction was recorded. */
  visibility: SocialVisibility;
  createdAt: string;
  updatedAt: string;
};

export type ReactionAggregate = {
  reactionId: string;
  count: number;
};

export type ReactionView = {
  target: ReactionTargetRef;
  vocabulary: ReactionDefinition[];
  aggregates: ReactionAggregate[];
  myReactionId: string | null;
  canReact: boolean;
  canViewCounts: boolean;
  reason?: string;
};

export type ReactionStoreV1 = {
  schemaVersion: 1;
  updatedAt: string;
  reactions: ReactionRecord[];
  /** Sliding-window timestamps for abuse-resistant rate limits. */
  rateEvents: string[];
};

export const REACTION_STORE_KEY = "capital_contextual_reactions_v1";
export const REACTION_STORE_SCHEMA_VERSION = 1 as const;

export type SetReactionResult =
  | { ok: true; view: ReactionView }
  | { ok: false; code: "not_authenticated" | "rate_limited" | "invalid_reaction" | "not_visible"; message: string };

export type RemoveReactionResult =
  | { ok: true; view: ReactionView }
  | { ok: false; code: "not_authenticated" | "rate_limited" | "not_visible" | "no_reaction"; message: string };
