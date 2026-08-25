import { appendRateEvent, loadReactionStore } from "./store";

const WINDOW_MS = 60_000;
const MAX_ACTIONS_PER_WINDOW = 12;
const MAX_CHANGES_PER_TARGET_PER_HOUR = 8;
const HOUR_MS = 3_600_000;

export type RateLimitResult = { ok: true } | { ok: false; retryAfterMs: number };

function pruneTimestamps(events: string[], windowMs: number, now: number): string[] {
  const cutoff = now - windowMs;
  return events.filter((ts) => {
    const raw = ts.includes("|") ? ts.split("|").pop()! : ts;
    return Date.parse(raw) >= cutoff;
  });
}

export function checkGlobalReactionRateLimit(now = Date.now()): RateLimitResult {
  const store = loadReactionStore();
  const recent = pruneTimestamps(store.rateEvents, WINDOW_MS, now);
  if (recent.length >= MAX_ACTIONS_PER_WINDOW) {
    const oldestRaw = recent[0]!;
    const oldest = Date.parse(oldestRaw.includes("|") ? oldestRaw.split("|").pop()! : oldestRaw);
    return { ok: false, retryAfterMs: Math.max(0, oldest + WINDOW_MS - now) };
  }
  return { ok: true };
}

export function checkTargetChangeRateLimit(
  reactorId: string,
  targetKey: string,
  now = Date.now(),
): RateLimitResult {
  const store = loadReactionStore();
  const cutoff = now - HOUR_MS;
  const prefix = `${reactorId}|${targetKey}|`;
  const changes = store.rateEvents.filter((e) => {
    if (!e.startsWith(prefix)) return false;
    const ts = e.slice(prefix.length);
    return Date.parse(ts) >= cutoff;
  }).length;
  if (changes >= MAX_CHANGES_PER_TARGET_PER_HOUR) {
    return { ok: false, retryAfterMs: HOUR_MS };
  }
  return { ok: true };
}

export function recordReactionRateEvent(
  reactorId: string,
  targetKey: string,
  at = new Date().toISOString(),
): void {
  appendRateEvent(`${reactorId}|${targetKey}|${at}`);
}

export const REACTION_RATE_LIMITS = {
  windowMs: WINDOW_MS,
  maxActionsPerWindow: MAX_ACTIONS_PER_WINDOW,
  maxChangesPerTargetPerHour: MAX_CHANGES_PER_TARGET_PER_HOUR,
  hourMs: HOUR_MS,
} as const;
