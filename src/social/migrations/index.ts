import type { SocialObjectStore, SocialObjectStoreV1 } from "../types";
import { SOCIAL_STORE_SCHEMA_VERSION } from "../types";

export type MigrationResult = {
  store: SocialObjectStore;
  fromVersion: number;
  toVersion: number;
  migrated: boolean;
};

/** Run all pending migrations until store reaches current schema version. */
export function migrateSocialObjectStore(raw: unknown): MigrationResult {
  const fromVersion = detectStoreVersion(raw);

  if (fromVersion === 0) {
    return {
      store: emptyStoreV1(),
      fromVersion: 0,
      toVersion: SOCIAL_STORE_SCHEMA_VERSION,
      migrated: true,
    };
  }

  if (fromVersion === SOCIAL_STORE_SCHEMA_VERSION) {
    return {
      store: raw as SocialObjectStoreV1,
      fromVersion,
      toVersion: SOCIAL_STORE_SCHEMA_VERSION,
      migrated: false,
    };
  }

  throw new Error(
    `Unsupported social object store version ${fromVersion}; expected ${SOCIAL_STORE_SCHEMA_VERSION}`,
  );
}

function detectStoreVersion(raw: unknown): number {
  if (raw === null || raw === undefined) return 0;
  if (typeof raw !== "object") return 0;
  const v = (raw as { schemaVersion?: unknown }).schemaVersion;
  return typeof v === "number" ? v : 0;
}

export function emptyStoreV1(deviceCreatorId?: string): SocialObjectStoreV1 {
  return {
    schemaVersion: SOCIAL_STORE_SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
    deviceCreatorId,
    objects: {},
  };
}
