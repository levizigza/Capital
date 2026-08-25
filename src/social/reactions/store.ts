import type { ReactionRecord, ReactionStoreV1 } from "./types";
import {
  REACTION_STORE_KEY,
  REACTION_STORE_SCHEMA_VERSION,
} from "./types";
import { ReactionStoreV1Schema } from "./schema";

let memoryStore: ReactionStoreV1 | null = null;

function emptyStore(): ReactionStoreV1 {
  return {
    schemaVersion: REACTION_STORE_SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
    reactions: [],
    rateEvents: [],
  };
}

function readRaw(): unknown {
  if (memoryStore) return memoryStore;
  try {
    const raw = localStorage.getItem(REACTION_STORE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

function writeStore(store: ReactionStoreV1): void {
  const parsed = ReactionStoreV1Schema.parse(store);
  memoryStore = parsed;
  try {
    localStorage.setItem(REACTION_STORE_KEY, JSON.stringify(parsed));
  } catch {
    /* quota */
  }
}

export function migrateReactionStore(raw: unknown): ReactionStoreV1 {
  if (raw === null || raw === undefined) return emptyStore();
  try {
    return ReactionStoreV1Schema.parse(raw);
  } catch {
    return emptyStore();
  }
}

export function loadReactionStore(): ReactionStoreV1 {
  return migrateReactionStore(readRaw());
}

export function persistReactionStore(store: ReactionStoreV1): void {
  writeStore({ ...store, updatedAt: new Date().toISOString() });
}

export function findReactionRecord(
  targetKind: ReactionRecord["targetKind"],
  targetId: string,
  reactorId: string,
): ReactionRecord | null {
  return (
    loadReactionStore().reactions.find(
      (r) =>
        r.targetKind === targetKind &&
        r.targetId === targetId &&
        r.reactorId === reactorId,
    ) ?? null
  );
}

export function listReactionsForTarget(
  targetKind: ReactionRecord["targetKind"],
  targetId: string,
): ReactionRecord[] {
  return loadReactionStore().reactions.filter(
    (r) => r.targetKind === targetKind && r.targetId === targetId,
  );
}

export function upsertReactionRecord(record: ReactionRecord): ReactionRecord {
  const store = loadReactionStore();
  const idx = store.reactions.findIndex(
    (r) =>
      r.targetKind === record.targetKind &&
      r.targetId === record.targetId &&
      r.reactorId === record.reactorId,
  );
  const reactions = [...store.reactions];
  if (idx >= 0) {
    reactions[idx] = record;
  } else {
    reactions.push(record);
  }
  persistReactionStore({ ...store, reactions });
  return record;
}

export function deleteReactionRecord(
  targetKind: ReactionRecord["targetKind"],
  targetId: string,
  reactorId: string,
): boolean {
  const store = loadReactionStore();
  const next = store.reactions.filter(
    (r) =>
      !(
        r.targetKind === targetKind &&
        r.targetId === targetId &&
        r.reactorId === reactorId
      ),
  );
  if (next.length === store.reactions.length) return false;
  persistReactionStore({ ...store, reactions: next });
  return true;
}

export function appendRateEvent(at: string): void {
  const store = loadReactionStore();
  const rateEvents = [...store.rateEvents, at].slice(-500);
  persistReactionStore({ ...store, rateEvents });
}

export function resetReactionStoreForTests(): void {
  memoryStore = null;
  try {
    localStorage.removeItem(REACTION_STORE_KEY);
  } catch {
    /* ignore */
  }
}

export function setReactionStoreForTests(store: ReactionStoreV1): void {
  memoryStore = store;
}
