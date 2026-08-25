import { analytics } from "@/islands/analytics";

import type { RunStoryCard } from "./types";

export async function trackStoryGenerated(card: RunStoryCard): Promise<void> {
  await analytics.track("story_generated", storyPayload(card));
}

export async function trackStoryOpened(card: RunStoryCard): Promise<void> {
  await analytics.track("story_opened", storyPayload(card));
}

export async function trackStoryShared(
  card: RunStoryCard,
  channel: "native" | "download" | "copy",
): Promise<void> {
  await analytics.track("story_shared", { ...storyPayload(card), channel });
}

function storyPayload(card: RunStoryCard): Record<string, unknown> {
  return {
    storyId: card.id,
    templateId: card.templateId,
    kind: card.kind,
    runId: card.runId,
    decisionId: card.decisionId,
    spoilerSafe: true,
  };
}
