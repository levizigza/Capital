import { analytics } from "@/islands/analytics";

import type { ReactionDefinition, ReactionTargetRef } from "./types";

export async function trackReactionSet(opts: {
  target: ReactionTargetRef;
  reactionId: string;
  previousReactionId: string | null;
  definition?: ReactionDefinition;
}): Promise<void> {
  await analytics.track("reaction_set", reactionPayload(opts.target, opts.reactionId, {
    previousReactionId: opts.previousReactionId,
    telemetryTag: opts.definition?.telemetryTag,
  }));
}

export async function trackReactionRemoved(opts: {
  target: ReactionTargetRef;
  reactionId: string;
  definition?: ReactionDefinition;
}): Promise<void> {
  await analytics.track("reaction_removed", reactionPayload(opts.target, opts.reactionId, {
    telemetryTag: opts.definition?.telemetryTag,
  }));
}

export async function trackReactionViewed(target: ReactionTargetRef): Promise<void> {
  await analytics.track("reaction_viewed", reactionPayload(target, undefined));
}

function reactionPayload(
  target: ReactionTargetRef,
  reactionId: string | undefined,
  extra?: Record<string, unknown>,
): Record<string, unknown> {
  return {
    targetKind: target.kind,
    targetId: target.targetId,
    runId: target.runId,
    decisionId: target.decisionId,
    visibility: target.visibility,
    reactionId,
    ...extra,
  };
}
