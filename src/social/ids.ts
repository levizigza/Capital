import { v4 as uuidv4 } from "uuid";

import type { SocialObjectKind } from "./types";

const KIND_PREFIX: Record<SocialObjectKind, string> = {
  creator: "cr",
  circle: "ci",
  world: "wo",
  scenario: "sc",
  run: "ru",
  decision: "de",
  event: "ev",
};

/** Stable prefixed id — survives export/import and future sync. */
export function createSocialObjectId(kind: SocialObjectKind): string {
  const prefix = KIND_PREFIX[kind];
  const suffix = uuidv4().replace(/-/g, "");
  return `${prefix}_${suffix}`;
}

export function parseSocialObjectKind(id: string): SocialObjectKind | null {
  const prefix = id.split("_")[0];
  for (const [kind, p] of Object.entries(KIND_PREFIX) as [SocialObjectKind, string][]) {
    if (p === prefix) return kind;
  }
  return null;
}

export function isSocialObjectId(id: string): boolean {
  return parseSocialObjectKind(id) !== null;
}
