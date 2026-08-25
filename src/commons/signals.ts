import type { CommonsEngagementEvent, CommonsTelemetryRecord, ScenarioEngagementSignals } from "./types";
import {
  COMMONS_TELEMETRY_SCHEMA_VERSION,
  COMMONS_TELEMETRY_STORE_KEY,
} from "./types";

const MAX_EVENTS = 5000;

function emptyStore() {
  return {
    schemaVersion: COMMONS_TELEMETRY_SCHEMA_VERSION as const,
    updatedAt: new Date().toISOString(),
    events: [] as CommonsTelemetryRecord[],
  };
}

function readStore() {
  try {
    const raw = localStorage.getItem(COMMONS_TELEMETRY_STORE_KEY);
    if (!raw) return emptyStore();
    const parsed = JSON.parse(raw);
    if (parsed.schemaVersion !== COMMONS_TELEMETRY_SCHEMA_VERSION) return emptyStore();
    return parsed;
  } catch {
    return emptyStore();
  }
}

function writeStore(store: ReturnType<typeof emptyStore>) {
  store.updatedAt = new Date().toISOString();
  localStorage.setItem(COMMONS_TELEMETRY_STORE_KEY, JSON.stringify(store));
}

export function appendCommonsTelemetry(record: CommonsTelemetryRecord): void {
  const store = readStore();
  store.events.unshift(record);
  store.events = store.events.slice(0, MAX_EVENTS);
  writeStore(store);
}

export function listCommonsTelemetry(versionId?: string): CommonsTelemetryRecord[] {
  const events = readStore().events;
  return versionId ? events.filter((e) => e.versionId === versionId) : events;
}

function countEvent(events: CommonsTelemetryRecord[], versionId: string, event: CommonsEngagementEvent) {
  return events.filter((e) => e.versionId === versionId && e.event === event).length;
}

function weeklyPlayStarts(events: CommonsTelemetryRecord[], versionId: string, nowIso: string) {
  const weekAgo = Date.parse(nowIso) - 7 * 24 * 60 * 60 * 1000;
  return events.filter(
    (e) =>
      e.versionId === versionId &&
      e.event === "play_start" &&
      Date.parse(e.ts) >= weekAgo,
  ).length;
}

export function buildEngagementSignals(
  versionId: string,
  creationId: string,
  nowIso: string,
  remixLineageCount = 0,
): ScenarioEngagementSignals {
  const events = listCommonsTelemetry(versionId);
  const playStarts = countEvent(events, versionId, "play_start");
  const playCompletes = countEvent(events, versionId, "play_complete");

  return {
    versionId,
    creationId,
    impressions: countEvent(events, versionId, "impression"),
    opens: countEvent(events, versionId, "open"),
    playStarts,
    playCompletes,
    replays: countEvent(events, versionId, "replay"),
    remixes: countEvent(events, versionId, "remix"),
    saves: countEvent(events, versionId, "save"),
    shares: countEvent(events, versionId, "share"),
    reactions: countEvent(events, versionId, "reaction"),
    completionRate: playStarts > 0 ? playCompletes / playStarts : 0,
    weeklyPlayStarts: weeklyPlayStarts(events, versionId, nowIso),
    remixLineageCount,
  };
}

export function countRemixReferences(
  versionId: string,
  allVersions: { remixSourceId: string | null }[],
): number {
  return allVersions.filter((v) => v.remixSourceId === versionId).length;
}
