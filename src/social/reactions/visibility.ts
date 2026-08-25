import type { SocialVisibility } from "../types";
import type { ReactionTargetRef } from "./types";

export type ReactionViewerContext = {
  reactorId: string | null;
  ownerId?: string | null;
  /** When true, viewer is in the same local circle (Family Room) as owner. */
  inCircle?: boolean;
};

/** Whether aggregate counts may be shown to this viewer. */
export function canViewReactionCounts(
  target: ReactionTargetRef,
  viewer: ReactionViewerContext,
): boolean {
  if (target.visibility === "public" || target.visibility === "unlisted") return true;
  if (target.visibility === "circle") {
    return Boolean(viewer.inCircle || isOwner(target, viewer));
  }
  return isOwner(target, viewer);
}

/** Whether the viewer may set or change a reaction on this target. */
export function canReactToTarget(
  target: ReactionTargetRef,
  viewer: ReactionViewerContext,
): boolean {
  if (!viewer.reactorId) return false;
  if (target.visibility === "private") {
    return isOwner(target, viewer);
  }
  if (target.visibility === "circle") {
    return Boolean(viewer.inCircle || isOwner(target, viewer));
  }
  return true;
}

function isOwner(target: ReactionTargetRef, viewer: ReactionViewerContext): boolean {
  if (!target.ownerId || !viewer.reactorId) return false;
  return target.ownerId === viewer.reactorId;
}

export function defaultRunStoryVisibility(openedAt?: string, sharedAt?: string): SocialVisibility {
  if (sharedAt) return "unlisted";
  if (openedAt) return "private";
  return "private";
}

export function defaultDecisionVisibility(): SocialVisibility {
  return "private";
}

export function reactionVisibilityReason(
  target: ReactionTargetRef,
  viewer: ReactionViewerContext,
): string | undefined {
  if (!viewer.reactorId) return "Sign in to react to shared decisions and stories.";
  if (canReactToTarget(target, viewer)) return undefined;
  if (target.visibility === "private") return "Only the owner can react while this is private.";
  if (target.visibility === "circle") return "Reactions open to your circle when this is shared there.";
  return "You cannot react to this target.";
}
