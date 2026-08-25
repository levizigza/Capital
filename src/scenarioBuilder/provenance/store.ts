import type {
  ScenarioPlayRecord,
  ScenarioPlayStoreV1,
  ScenarioPublishedVersion,
  ScenarioVersionStoreV1,
} from "./types";
import {
  PLAY_STORE_SCHEMA_VERSION,
  SCENARIO_PLAY_STORE_KEY,
  SCENARIO_VERSION_STORE_KEY,
  VERSION_STORE_SCHEMA_VERSION,
} from "./types";
import { assertVersionImmutable } from "./snapshot";

const MAX_PLAYS = 500;
const MAX_VERSIONS = 200;

function emptyVersionStore(): ScenarioVersionStoreV1 {
  return { schemaVersion: VERSION_STORE_SCHEMA_VERSION, updatedAt: new Date().toISOString(), versions: [] };
}

function emptyPlayStore(): ScenarioPlayStoreV1 {
  return { schemaVersion: PLAY_STORE_SCHEMA_VERSION, updatedAt: new Date().toISOString(), plays: [] };
}

function readVersionStore(): ScenarioVersionStoreV1 {
  try {
    const raw = localStorage.getItem(SCENARIO_VERSION_STORE_KEY);
    if (!raw) return emptyVersionStore();
    const parsed = JSON.parse(raw) as ScenarioVersionStoreV1;
    if (parsed.schemaVersion !== VERSION_STORE_SCHEMA_VERSION) return emptyVersionStore();
    return parsed;
  } catch {
    return emptyVersionStore();
  }
}

function writeVersionStore(store: ScenarioVersionStoreV1): void {
  store.updatedAt = new Date().toISOString();
  localStorage.setItem(SCENARIO_VERSION_STORE_KEY, JSON.stringify(store));
}

function readPlayStore(): ScenarioPlayStoreV1 {
  try {
    const raw = localStorage.getItem(SCENARIO_PLAY_STORE_KEY);
    if (!raw) return emptyPlayStore();
    const parsed = JSON.parse(raw) as ScenarioPlayStoreV1;
    if (parsed.schemaVersion !== PLAY_STORE_SCHEMA_VERSION) return emptyPlayStore();
    return parsed;
  } catch {
    return emptyPlayStore();
  }
}

function writePlayStore(store: ScenarioPlayStoreV1): void {
  store.updatedAt = new Date().toISOString();
  localStorage.setItem(SCENARIO_PLAY_STORE_KEY, JSON.stringify(store));
}

/** Append-only — rejects duplicate versionId or mutation of existing rows. */
export function appendPublishedVersion(version: ScenarioPublishedVersion): ScenarioPublishedVersion {
  const store = readVersionStore();
  if (store.versions.some((v) => v.versionId === version.versionId)) {
    throw new Error(`Version ${version.versionId} already exists — published versions are immutable.`);
  }

  const frozen = structuredClone(version);
  assertVersionImmutable(frozen, "read");

  store.versions.unshift(frozen);
  store.versions = store.versions.slice(0, MAX_VERSIONS);
  writeVersionStore(store);
  return frozen;
}

export function getPublishedVersion(versionId: string): ScenarioPublishedVersion | null {
  const version = readVersionStore().versions.find((v) => v.versionId === versionId) ?? null;
  if (version) assertVersionImmutable(version, "read");
  return version ? structuredClone(version) : null;
}

export function listVersionsForCreation(creationId: string): ScenarioPublishedVersion[] {
  return readVersionStore()
    .versions.filter((v) => v.creationId === creationId)
    .sort((a, b) => a.versionNumber - b.versionNumber)
    .map((v) => structuredClone(v));
}

export function getLatestPublishedVersion(creationId: string): ScenarioPublishedVersion | null {
  const versions = listVersionsForCreation(creationId);
  return versions[versions.length - 1] ?? null;
}

export function listAllPublishedVersions(): ScenarioPublishedVersion[] {
  return readVersionStore().versions.map((v) => structuredClone(v));
}

/** Attempt in-place mutation — always fails for published versions. */
export function tryMutatePublishedVersion(
  versionId: string,
  patch: Partial<ScenarioPublishedVersion>,
): { ok: false; message: string } {
  const existing = readVersionStore().versions.find((v) => v.versionId === versionId);
  if (!existing) {
    return { ok: false, message: "Version not found." };
  }
  try {
    assertVersionImmutable(existing, "patch");
  } catch (e) {
    return {
      ok: false,
      message: e instanceof Error ? e.message : "Published versions cannot be mutated.",
    };
  }
  void patch;
  return { ok: false, message: "Published versions cannot be mutated." };
}

export function appendPlayRecord(record: ScenarioPlayRecord): ScenarioPlayRecord {
  const store = readPlayStore();
  store.plays.unshift(record);
  store.plays = store.plays.slice(0, MAX_PLAYS);
  writePlayStore(store);
  return record;
}

export function getPlayRecord(playId: string): ScenarioPlayRecord | null {
  return readPlayStore().plays.find((p) => p.playId === playId) ?? null;
}

export function getPlaysForVersion(versionId: string): ScenarioPlayRecord[] {
  return readPlayStore().plays.filter((p) => p.versionId === versionId);
}

export function resolvePlayByRunId(runId: string): ScenarioPlayRecord | null {
  return readPlayStore().plays.find((p) => p.runId === runId) ?? null;
}

export function loadVersionStore(): ScenarioVersionStoreV1 {
  return readVersionStore();
}

export function loadPlayStore(): ScenarioPlayStoreV1 {
  return readPlayStore();
}
