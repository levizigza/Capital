import type { SocialObject, SocialObjectKind, SocialObjectStore } from "./types";
import { SOCIAL_STORE_KEY } from "./types";
import { parseSocialObjectStore, SocialObjectSchema } from "./schema";
import { migrateSocialObjectStore, emptyStoreV1 } from "./migrations/index";
import { validateParentKinds } from "./hierarchy";
import { createSocialObjectId } from "./ids";
import { createCreatorObject } from "./create";

let memoryStore: SocialObjectStore | null = null;

function readRaw(): unknown {
  if (memoryStore) return memoryStore;
  try {
    const raw = localStorage.getItem(SOCIAL_STORE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

function writeStore(store: SocialObjectStore): void {
  const parsed = parseSocialObjectStore(store);
  memoryStore = parsed;
  try {
    localStorage.setItem(SOCIAL_STORE_KEY, JSON.stringify(parsed));
  } catch {
    /* quota — memoryStore still updated for session */
  }
}

/** Load store, migrating from v0 (missing) when needed. */
export function loadSocialObjectStore(): SocialObjectStore {
  const raw = readRaw();
  if (!raw) {
    const empty = emptyStoreV1();
    writeStore(empty);
    return empty;
  }

  try {
    const migrated = migrateSocialObjectStore(raw);
    if (migrated.migrated) {
      writeStore(migrated.store);
    }
    return parseSocialObjectStore(migrated.store);
  } catch {
    const empty = emptyStoreV1();
    writeStore(empty);
    return empty;
  }
}

export function persistSocialObjectStore(store: SocialObjectStore): void {
  writeStore({
    ...store,
    updatedAt: new Date().toISOString(),
  });
}

/** Ensure a device-local creator root exists. */
export function ensureDeviceCreator(displayName: string): SocialObject {
  const store = loadSocialObjectStore();
  if (store.deviceCreatorId && store.objects[store.deviceCreatorId]) {
    return store.objects[store.deviceCreatorId]!;
  }

  const creator = createCreatorObject(
    { displayName },
    { visibility: "private", shareable: false, provenanceSource: "system" },
  );

  const next: SocialObjectStore = {
    ...store,
    deviceCreatorId: creator.id,
    objects: { ...store.objects, [creator.id]: creator },
  };
  persistSocialObjectStore(next);
  return creator;
}

export type UpsertResult =
  | { ok: true; object: SocialObject }
  | { ok: false; error: string; violations?: ReturnType<typeof validateParentKinds> };

export function upsertSocialObject(obj: SocialObject): UpsertResult {
  const parsed = SocialObjectSchema.safeParse(obj);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.message };
  }

  const violations = validateParentKinds(parsed.data);
  if (violations.length > 0) {
    return { ok: false, error: violations[0]!.message, violations };
  }

  const store = loadSocialObjectStore();
  const next: SocialObjectStore = {
    ...store,
    objects: { ...store.objects, [parsed.data.id]: parsed.data },
  };
  persistSocialObjectStore(next);
  return { ok: true, object: parsed.data };
}

export function getSocialObject(id: string): SocialObject | null {
  const store = loadSocialObjectStore();
  return store.objects[id] ?? null;
}

export function deleteSocialObject(id: string): boolean {
  const store = loadSocialObjectStore();
  if (!store.objects[id]) return false;
  const { [id]: _removed, ...rest } = store.objects;
  persistSocialObjectStore({ ...store, objects: rest });
  return true;
}

export function querySocialObjectsByKind(kind: SocialObjectKind): SocialObject[] {
  const store = loadSocialObjectStore();
  return Object.values(store.objects).filter((o) => o.kind === kind);
}

export function querySocialObjectsByOwner(ownerId: string): SocialObject[] {
  const store = loadSocialObjectStore();
  return Object.values(store.objects).filter((o) => o.ownerId === ownerId);
}

export function querySocialObjectsByParent(parentId: string): SocialObject[] {
  const store = loadSocialObjectStore();
  return Object.values(store.objects).filter((o) =>
    o.parents.some((p) => p.id === parentId),
  );
}

export function findByLegacyRef(
  system: NonNullable<SocialObject["legacyRef"]>["system"],
  legacyId: string,
): SocialObject | null {
  const store = loadSocialObjectStore();
  return (
    Object.values(store.objects).find(
      (o) => o.legacyRef?.system === system && o.legacyRef.id === legacyId,
    ) ?? null
  );
}

/** Test-only — reset in-memory + localStorage store. */
export function resetSocialObjectStoreForTests(): void {
  memoryStore = null;
  try {
    localStorage.removeItem(SOCIAL_STORE_KEY);
  } catch {
    /* ignore */
  }
}

/** Test-only — inject store without localStorage. */
export function setSocialObjectStoreForTests(store: SocialObjectStore): void {
  memoryStore = store;
}

export function createEphemeralOwnerId(): string {
  return createSocialObjectId("creator");
}
