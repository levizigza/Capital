import type {
  AlternateTimelineAttempt,
  CommunitySeedStore,
  CommunityWitnessRecord,
  DecisionArtifact,
  TakeChallengeRecord,
} from "./types";
import { COMMUNITY_SEED_STORE_KEY } from "./types";

const MAX_ARTIFACTS = 48;
const MAX_WITNESSES = 96;
const MAX_ALTERNATES = 96;
const MAX_CHALLENGES = 32;

function emptyStore(): CommunitySeedStore {
  return {
    schemaVersion: 1,
    updatedAt: new Date().toISOString(),
    artifacts: [],
    witnesses: [],
    alternateAttempts: [],
    takeChallenges: [],
  };
}

function readStore(): CommunitySeedStore {
  try {
    const raw = localStorage.getItem(COMMUNITY_SEED_STORE_KEY);
    if (!raw) return emptyStore();
    const parsed = JSON.parse(raw) as CommunitySeedStore;
    if (parsed.schemaVersion !== 1) return emptyStore();
    return {
      ...emptyStore(),
      ...parsed,
      artifacts: Array.isArray(parsed.artifacts) ? parsed.artifacts : [],
      witnesses: Array.isArray(parsed.witnesses) ? parsed.witnesses : [],
      alternateAttempts: Array.isArray(parsed.alternateAttempts) ? parsed.alternateAttempts : [],
      takeChallenges: Array.isArray(parsed.takeChallenges) ? parsed.takeChallenges : [],
    };
  } catch {
    return emptyStore();
  }
}

function writeStore(store: CommunitySeedStore): void {
  localStorage.setItem(
    COMMUNITY_SEED_STORE_KEY,
    JSON.stringify({ ...store, updatedAt: new Date().toISOString() }),
  );
}

export function saveDecisionArtifact(artifact: DecisionArtifact): DecisionArtifact {
  const store = readStore();
  const without = store.artifacts.filter((a) => a.scarId !== artifact.scarId);
  store.artifacts = [artifact, ...without].slice(0, MAX_ARTIFACTS);
  writeStore(store);
  return artifact;
}

export function getLatestArtifactForScar(scarId: string): DecisionArtifact | null {
  return readStore().artifacts.find((a) => a.scarId === scarId) ?? null;
}

export function recordCommunityWitness(
  opts: Omit<CommunityWitnessRecord, "id" | "at">,
): CommunityWitnessRecord {
  const record: CommunityWitnessRecord = {
    ...opts,
    id: `cw_${Date.now().toString(36).slice(2, 8)}`,
    at: new Date().toISOString(),
  };
  const store = readStore();
  store.witnesses = [record, ...store.witnesses].slice(0, MAX_WITNESSES);
  writeStore(store);
  return record;
}

export function recordAlternateAttempt(
  opts: Omit<AlternateTimelineAttempt, "id" | "at">,
): AlternateTimelineAttempt {
  const record: AlternateTimelineAttempt = {
    ...opts,
    id: `alt_${Date.now().toString(36).slice(2, 8)}`,
    at: new Date().toISOString(),
  };
  const store = readStore();
  store.alternateAttempts = [record, ...store.alternateAttempts].slice(0, MAX_ALTERNATES);
  writeStore(store);
  return record;
}

export function recordTakeChallenge(
  opts: Omit<TakeChallengeRecord, "id" | "at">,
): TakeChallengeRecord {
  const record: TakeChallengeRecord = {
    ...opts,
    id: `tc_${Date.now().toString(36).slice(2, 8)}`,
    at: new Date().toISOString(),
  };
  const store = readStore();
  store.takeChallenges = [record, ...store.takeChallenges].slice(0, MAX_CHALLENGES);
  writeStore(store);
  return record;
}

export function listCommunityWitnesses(scarId?: string): CommunityWitnessRecord[] {
  const all = readStore().witnesses;
  return scarId ? all.filter((w) => w.scarId === scarId) : all;
}

export function exportCommunitySeedJson(): string {
  return JSON.stringify(readStore(), null, 2);
}
