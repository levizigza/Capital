import type { ScenarioBuilderStoreV1, ScenarioDraft } from "./types";
import { createInitialPublicationState } from "./workflow/types";
import {
  SCENARIO_BUILDER_SCHEMA_VERSION,
  SCENARIO_BUILDER_STORE_KEY,
} from "./types";

const MAX_DRAFTS = 20;

function emptyStore(): ScenarioBuilderStoreV1 {
  return {
    schemaVersion: SCENARIO_BUILDER_SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
    drafts: [],
    hasCompletedGuidedBuild: false,
  };
}

function readStore(): ScenarioBuilderStoreV1 {
  try {
    const raw = localStorage.getItem(SCENARIO_BUILDER_STORE_KEY);
    if (!raw) return emptyStore();
    const parsed = JSON.parse(raw) as ScenarioBuilderStoreV1;
    if (parsed.schemaVersion !== SCENARIO_BUILDER_SCHEMA_VERSION) return emptyStore();
    return parsed;
  } catch {
    return emptyStore();
  }
}

function writeStore(store: ScenarioBuilderStoreV1): void {
  store.updatedAt = new Date().toISOString();
  localStorage.setItem(SCENARIO_BUILDER_STORE_KEY, JSON.stringify(store));
}

export function loadScenarioBuilderStore(): ScenarioBuilderStoreV1 {
  return readStore();
}

export function hasCompletedGuidedBuild(): boolean {
  return readStore().hasCompletedGuidedBuild;
}

export function markGuidedBuildComplete(): void {
  const store = readStore();
  store.hasCompletedGuidedBuild = true;
  writeStore(store);
}

function normalizeDraft(draft: ScenarioDraft): ScenarioDraft {
  return {
    ...draft,
    publication: draft.publication ?? createInitialPublicationState(),
  };
}

export function upsertScenarioDraft(draft: ScenarioDraft): ScenarioDraft {
  const store = readStore();
  const idx = store.drafts.findIndex((d) => d.draftId === draft.draftId);
  const next = normalizeDraft({ ...draft, updatedAt: new Date().toISOString() });
  if (idx >= 0) store.drafts[idx] = next;
  else store.drafts.unshift(next);
  store.drafts = store.drafts.slice(0, MAX_DRAFTS);
  writeStore(store);
  return next;
}

export function getScenarioDraft(draftId: string): ScenarioDraft | null {
  const draft = readStore().drafts.find((d) => d.draftId === draftId) ?? null;
  return draft ? normalizeDraft(draft) : null;
}

export function deleteScenarioDraft(draftId: string): void {
  const store = readStore();
  store.drafts = store.drafts.filter((d) => d.draftId !== draftId);
  writeStore(store);
}

export function listScenarioDrafts(ownerId?: string): ScenarioDraft[] {
  const drafts = readStore().drafts;
  return ownerId ? drafts.filter((d) => d.ownerId === ownerId) : drafts;
}
