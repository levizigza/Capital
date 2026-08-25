import { analytics } from "@/islands/analytics";
import { appendCommonsTelemetry } from "./signals";
import type { TrackCommonsEventInput } from "./types";

function newEventId(): string {
  return `cmn_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

const ANALYTICS_MAP = {
  impression: "commons_impression",
  open: "commons_open",
  play_start: "commons_play_start",
  play_complete: "commons_play_complete",
  replay: "commons_replay",
  remix: "commons_remix",
  save: "commons_save",
  share: "commons_share",
  reaction: "commons_reaction",
} as const;

export async function trackCommonsEvent(input: TrackCommonsEventInput): Promise<void> {
  const record = {
    id: newEventId(),
    event: input.event,
    versionId: input.versionId,
    creationId: input.creationId,
    playerId: input.playerId,
    collectionId: input.collectionId,
    ts: new Date().toISOString(),
  };

  appendCommonsTelemetry(record);

  const analyticsName = ANALYTICS_MAP[input.event];
  await analytics.track(analyticsName, {
    versionId: input.versionId,
    creationId: input.creationId,
    collectionId: input.collectionId,
    playerId: input.playerId,
  });
}

export { ANALYTICS_MAP as COMMONS_ANALYTICS_EVENTS };
