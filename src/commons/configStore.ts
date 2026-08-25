import type { CommonsConfigStoreV1 } from "./types";
import {
  COMMONS_CONFIG_SCHEMA_VERSION,
  COMMONS_CONFIG_STORE_KEY,
} from "./types";

function emptyConfig(): CommonsConfigStoreV1 {
  return {
    schemaVersion: COMMONS_CONFIG_SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
    staffPickVersionIds: [],
    friendPlayedVersionIds: [],
  };
}

function readConfig(): CommonsConfigStoreV1 {
  try {
    const raw = localStorage.getItem(COMMONS_CONFIG_STORE_KEY);
    if (!raw) return emptyConfig();
    const parsed = JSON.parse(raw) as CommonsConfigStoreV1;
    if (parsed.schemaVersion !== COMMONS_CONFIG_SCHEMA_VERSION) return emptyConfig();
    return parsed;
  } catch {
    return emptyConfig();
  }
}

function writeConfig(config: CommonsConfigStoreV1): void {
  config.updatedAt = new Date().toISOString();
  localStorage.setItem(COMMONS_CONFIG_STORE_KEY, JSON.stringify(config));
}

export function getCommonsConfig(): CommonsConfigStoreV1 {
  return readConfig();
}

export function setStaffPicks(versionIds: string[]): void {
  const config = readConfig();
  config.staffPickVersionIds = [...new Set(versionIds)];
  writeConfig(config);
}

export function setFriendPlayed(versionIds: string[]): void {
  const config = readConfig();
  config.friendPlayedVersionIds = [...new Set(versionIds)];
  writeConfig(config);
}

export function seedDemoCommonsConfig(publicVersionIds: string[]): void {
  const config = readConfig();
  if (config.staffPickVersionIds.length > 0) return;
  config.staffPickVersionIds = publicVersionIds.slice(0, 3);
  config.friendPlayedVersionIds = publicVersionIds.slice(1, 4);
  writeConfig(config);
}
