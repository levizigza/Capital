import type { RunStoryCard, RunStoryStoreV1 } from "./types";
import {
  RUN_STORY_STORE_KEY,
  RUN_STORY_STORE_SCHEMA_VERSION,
  MAX_RUN_STORY_CARDS,
} from "./types";

let memoryStore: RunStoryStoreV1 | null = null;

function emptyStore(): RunStoryStoreV1 {
  return {
    schemaVersion: RUN_STORY_STORE_SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
    cards: [],
    generatedKeys: [],
  };
}

function readRaw(): unknown {
  if (memoryStore) return memoryStore;
  try {
    const raw = localStorage.getItem(RUN_STORY_STORE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

function writeStore(store: RunStoryStoreV1): void {
  memoryStore = store;
  try {
    localStorage.setItem(RUN_STORY_STORE_KEY, JSON.stringify(store));
  } catch {
    /* quota */
  }
}

export function migrateRunStoryStore(raw: unknown): RunStoryStoreV1 {
  if (raw === null || raw === undefined) return emptyStore();
  if (typeof raw !== "object") return emptyStore();
  const v = (raw as { schemaVersion?: number }).schemaVersion;
  if (v === RUN_STORY_STORE_SCHEMA_VERSION) {
    return raw as RunStoryStoreV1;
  }
  return emptyStore();
}

export function loadRunStoryStore(): RunStoryStoreV1 {
  return migrateRunStoryStore(readRaw());
}

export function makeStoryDedupeKey(
  templateId: string,
  runId: string,
  entryTs?: string,
): string {
  return `${templateId}:${runId}:${entryTs ?? "save"}`;
}

export function hasGeneratedStoryKey(key: string): boolean {
  return loadRunStoryStore().generatedKeys.includes(key);
}

export function saveRunStory(card: RunStoryCard, dedupeKey: string): void {
  const store = loadRunStoryStore();
  if (store.generatedKeys.includes(dedupeKey)) return;
  const cards = [card, ...store.cards.filter((c) => c.id !== card.id)].slice(0, MAX_RUN_STORY_CARDS);
  writeStore({
    schemaVersion: RUN_STORY_STORE_SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
    cards,
    generatedKeys: [...store.generatedKeys, dedupeKey].slice(-MAX_RUN_STORY_CARDS * 2),
  });
}

export function getRunStoryById(id: string): RunStoryCard | null {
  return loadRunStoryStore().cards.find((c) => c.id === id) ?? null;
}

export function getLatestUnopenedRunStory(): RunStoryCard | null {
  return loadRunStoryStore().cards.find((c) => !c.openedAt) ?? null;
}

export function markRunStoryOpened(cardId: string): RunStoryCard | null {
  const store = loadRunStoryStore();
  const idx = store.cards.findIndex((c) => c.id === cardId);
  if (idx < 0) return null;
  const openedAt = new Date().toISOString();
  const next = { ...store.cards[idx]!, openedAt };
  const cards = [...store.cards];
  cards[idx] = next;
  writeStore({ ...store, cards, updatedAt: openedAt });
  return next;
}

export function markRunStoryShared(cardId: string): RunStoryCard | null {
  const store = loadRunStoryStore();
  const idx = store.cards.findIndex((c) => c.id === cardId);
  if (idx < 0) return null;
  const sharedAt = new Date().toISOString();
  const next = { ...store.cards[idx]!, sharedAt };
  const cards = [...store.cards];
  cards[idx] = next;
  writeStore({ ...store, cards, updatedAt: sharedAt });
  return next;
}

export function resetRunStoryStoreForTests(): void {
  memoryStore = null;
  try {
    localStorage.removeItem(RUN_STORY_STORE_KEY);
  } catch {
    /* ignore */
  }
}
