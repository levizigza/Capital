import type { RemixScenarioRecord, RemixStoreV1 } from "./types";
import { REMIX_STORE_KEY, REMIX_STORE_SCHEMA_VERSION } from "./types";
import { RemixStoreV1Schema } from "./schema";

let memoryStore: RemixStoreV1 | null = null;

function emptyStore(): RemixStoreV1 {
  return {
    schemaVersion: REMIX_STORE_SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
    records: [],
    approvedOriginalIds: [],
  };
}

function readRaw(): unknown {
  if (memoryStore) return memoryStore;
  try {
    const raw = localStorage.getItem(REMIX_STORE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

function writeStore(store: RemixStoreV1): void {
  const parsed = RemixStoreV1Schema.parse(store);
  memoryStore = parsed;
  try {
    localStorage.setItem(REMIX_STORE_KEY, JSON.stringify(parsed));
  } catch {
    /* quota */
  }
}

export function loadRemixStore(): RemixStoreV1 {
  const raw = readRaw();
  if (!raw) return emptyStore();
  try {
    return RemixStoreV1Schema.parse(raw);
  } catch {
    return emptyStore();
  }
}

export function getRemixRecordByScenarioId(scenarioId: string): RemixScenarioRecord | null {
  return loadRemixStore().records.find((r) => r.scenarioId === scenarioId) ?? null;
}

export function getRemixRecordByLevelId(levelId: string): RemixScenarioRecord | null {
  return loadRemixStore().records.find((r) => r.levelId === levelId) ?? null;
}

export function isApprovedOriginalScenario(scenarioId: string): boolean {
  return loadRemixStore().approvedOriginalIds.includes(scenarioId);
}

export function markScenarioApproved(scenarioId: string): void {
  const store = loadRemixStore();
  if (store.approvedOriginalIds.includes(scenarioId)) return;
  writeStore({
    ...store,
    approvedOriginalIds: [...store.approvedOriginalIds, scenarioId],
    updatedAt: new Date().toISOString(),
  });
}

export function upsertRemixRecord(record: RemixScenarioRecord): RemixScenarioRecord {
  const store = loadRemixStore();
  const idx = store.records.findIndex((r) => r.scenarioId === record.scenarioId);
  const records = [...store.records];
  if (idx >= 0) records[idx] = record;
  else records.unshift(record);
  writeStore({
    ...store,
    records: records.slice(0, 80),
    updatedAt: new Date().toISOString(),
  });
  return record;
}

export function resetRemixStoreForTests(): void {
  memoryStore = null;
  try {
    localStorage.removeItem(REMIX_STORE_KEY);
  } catch {
    /* ignore */
  }
}

export function setRemixStoreForTests(store: RemixStoreV1): void {
  memoryStore = store;
}
