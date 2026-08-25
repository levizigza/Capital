import type { WwydChallenge, WwydStoreV1 } from "./types";
import { WWYD_STORE_KEY, WWYD_STORE_SCHEMA_VERSION, MAX_WWYD_CHALLENGES } from "./types";
import { WwydStoreV1Schema } from "./schema";

let memoryStore: WwydStoreV1 | null = null;

function emptyStore(): WwydStoreV1 {
  return {
    schemaVersion: WWYD_STORE_SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
    challenges: [],
    createdKeys: [],
  };
}

function readRaw(): unknown {
  if (memoryStore) return memoryStore;
  try {
    const raw = localStorage.getItem(WWYD_STORE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

function writeStore(store: WwydStoreV1): void {
  const parsed = WwydStoreV1Schema.parse(store);
  memoryStore = parsed;
  try {
    localStorage.setItem(WWYD_STORE_KEY, JSON.stringify(parsed));
  } catch {
    /* quota */
  }
}

export function migrateWwydStore(raw: unknown): WwydStoreV1 {
  if (raw === null || raw === undefined) return emptyStore();
  try {
    return WwydStoreV1Schema.parse(raw);
  } catch {
    return emptyStore();
  }
}

export function loadWwydStore(): WwydStoreV1 {
  return migrateWwydStore(readRaw());
}

export function getWwydChallengeById(id: string): WwydChallenge | null {
  return loadWwydStore().challenges.find((c) => c.id === id) ?? null;
}

export function getWwydChallengeByDecisionId(decisionId: string): WwydChallenge | null {
  return loadWwydStore().challenges.find((c) => c.decisionId === decisionId) ?? null;
}

export function hasWwydCreatedKey(key: string): boolean {
  return loadWwydStore().createdKeys.includes(key);
}

export function saveWwydChallenge(challenge: WwydChallenge, dedupeKey: string): WwydChallenge {
  const store = loadWwydStore();
  const existing = store.challenges.find((c) => c.decisionId === challenge.decisionId);
  if (existing) return existing;

  const challenges = [challenge, ...store.challenges].slice(0, MAX_WWYD_CHALLENGES);
  writeStore({
    schemaVersion: WWYD_STORE_SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
    challenges,
    createdKeys: [...store.createdKeys, dedupeKey].slice(-MAX_WWYD_CHALLENGES * 2),
  });
  return challenge;
}

export function updateWwydChallenge(challenge: WwydChallenge): WwydChallenge {
  const store = loadWwydStore();
  const idx = store.challenges.findIndex((c) => c.id === challenge.id);
  if (idx < 0) return challenge;
  const challenges = [...store.challenges];
  challenges[idx] = challenge;
  writeStore({
    ...store,
    challenges,
    updatedAt: new Date().toISOString(),
  });
  return challenge;
}

export function resetWwydStoreForTests(): void {
  memoryStore = null;
  try {
    localStorage.removeItem(WWYD_STORE_KEY);
  } catch {
    /* ignore */
  }
}
