import type {
  ReactionAggregate,
  ReactionTargetRef,
  ReactionView,
  RemoveReactionResult,
  SetReactionResult,
} from "./types";
import { getActiveReactionVocabulary, getReactionDefinition, isValidReactionId } from "./vocabulary";
import {
  deleteReactionRecord,
  findReactionRecord,
  listReactionsForTarget,
  upsertReactionRecord,
} from "./store";
import {
  canReactToTarget,
  canViewReactionCounts,
  reactionVisibilityReason,
  type ReactionViewerContext,
} from "./visibility";
import {
  checkGlobalReactionRateLimit,
  checkTargetChangeRateLimit,
  recordReactionRateEvent,
} from "./rateLimit";
import { trackReactionRemoved, trackReactionSet } from "./telemetry";

function targetKey(target: ReactionTargetRef): string {
  return `${target.kind}:${target.targetId}`;
}

function buildAggregates(
  target: ReactionTargetRef,
  viewer: ReactionViewerContext,
): ReactionAggregate[] {
  const vocabulary = getActiveReactionVocabulary();
  if (!canViewReactionCounts(target, viewer)) {
    return vocabulary.map((v) => ({ reactionId: v.id, count: 0 }));
  }

  const records = listReactionsForTarget(target.kind, target.targetId);
  const counts = new Map<string, number>();
  for (const v of vocabulary) counts.set(v.id, 0);
  for (const r of records) {
    if (!counts.has(r.reactionId)) continue;
    counts.set(r.reactionId, (counts.get(r.reactionId) ?? 0) + 1);
  }

  return vocabulary.map((v) => ({
    reactionId: v.id,
    count: counts.get(v.id) ?? 0,
  }));
}

export function buildReactionView(
  target: ReactionTargetRef,
  viewer: ReactionViewerContext,
): ReactionView {
  const vocabulary = getActiveReactionVocabulary();
  const my = viewer.reactorId
    ? findReactionRecord(target.kind, target.targetId, viewer.reactorId)
    : null;

  return {
    target,
    vocabulary,
    aggregates: buildAggregates(target, viewer),
    myReactionId: my?.reactionId ?? null,
    canReact: canReactToTarget(target, viewer),
    canViewCounts: canViewReactionCounts(target, viewer),
    reason: reactionVisibilityReason(target, viewer),
  };
}

export function setContextualReaction(
  target: ReactionTargetRef,
  reactionId: string,
  viewer: ReactionViewerContext,
): SetReactionResult {
  if (!viewer.reactorId) {
    return { ok: false, code: "not_authenticated", message: "Sign in to react." };
  }
  if (!canReactToTarget(target, viewer)) {
    return { ok: false, code: "not_visible", message: reactionVisibilityReason(target, viewer) ?? "Cannot react." };
  }
  if (!isValidReactionId(reactionId)) {
    return { ok: false, code: "invalid_reaction", message: "Unknown reaction." };
  }

  const global = checkGlobalReactionRateLimit();
  if (!global.ok) {
    return {
      ok: false,
      code: "rate_limited",
      message: "Too many reactions — try again in a moment.",
    };
  }

  const perTarget = checkTargetChangeRateLimit(viewer.reactorId, targetKey(target));
  if (!perTarget.ok) {
    return {
      ok: false,
      code: "rate_limited",
      message: "Too many changes on this story — try again later.",
    };
  }

  const existing = findReactionRecord(target.kind, target.targetId, viewer.reactorId);
  const now = new Date().toISOString();
  const previousReactionId = existing?.reactionId ?? null;

  upsertReactionRecord({
    targetKind: target.kind,
    targetId: target.targetId,
    reactorId: viewer.reactorId,
    reactionId,
    visibility: target.visibility,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  });
  recordReactionRateEvent(viewer.reactorId, targetKey(target), now);

  const view = buildReactionView(target, viewer);
  void trackReactionSet({
    target,
    reactionId,
    previousReactionId,
    definition: getReactionDefinition(reactionId),
  });
  return { ok: true, view };
}

export function removeContextualReaction(
  target: ReactionTargetRef,
  viewer: ReactionViewerContext,
): RemoveReactionResult {
  if (!viewer.reactorId) {
    return { ok: false, code: "not_authenticated", message: "Sign in to remove your reaction." };
  }
  if (!canReactToTarget(target, viewer)) {
    return { ok: false, code: "not_visible", message: reactionVisibilityReason(target, viewer) ?? "Cannot react." };
  }

  const global = checkGlobalReactionRateLimit();
  if (!global.ok) {
    return {
      ok: false,
      code: "rate_limited",
      message: "Too many reactions — try again in a moment.",
    };
  }

  const existing = findReactionRecord(target.kind, target.targetId, viewer.reactorId);
  if (!existing) {
    return { ok: false, code: "no_reaction", message: "No reaction to remove." };
  }

  deleteReactionRecord(target.kind, target.targetId, viewer.reactorId);
  recordReactionRateEvent(viewer.reactorId, targetKey(target));

  const view = buildReactionView(target, viewer);
  void trackReactionRemoved({
    target,
    reactionId: existing.reactionId,
    definition: getReactionDefinition(existing.reactionId),
  });
  return { ok: true, view };
}

export function reactionTargetFromRunStory(card: {
  id: string;
  runId: string;
  decisionId: string;
  openedAt?: string;
  sharedAt?: string;
}): ReactionTargetRef {
  const visibility = card.sharedAt ? "unlisted" : card.openedAt ? "private" : "private";
  return {
    kind: "run_story",
    targetId: card.id,
    runId: card.runId,
    decisionId: card.decisionId,
    visibility,
  };
}

export function reactionTargetFromDecision(opts: {
  timelineId: string;
  entryTimestamp: string;
  runId?: string;
  ownerId?: string;
  visibility?: ReactionTargetRef["visibility"];
}): ReactionTargetRef {
  const decisionId = `de_${opts.timelineId}_${opts.entryTimestamp.replace(/\W/g, "").slice(0, 12)}`;
  return {
    kind: "decision",
    targetId: decisionId,
    runId: opts.runId ?? opts.timelineId,
    decisionId,
    ownerId: opts.ownerId,
    visibility: opts.visibility ?? "private",
  };
}
