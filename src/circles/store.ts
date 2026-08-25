import {
  secureGetItemSync,
  secureRemoveItem,
  secureSetItemSync,
  sanitizePlainText,
  safeJsonParse,
} from "@/security";
import type { CapitalCircle, CirclesIndexStoreV1 } from "./types";
import { CIRCLES_ACTIVE_STORE_KEY, CIRCLES_INDEX_STORE_KEY, CIRCLES_SCHEMA_VERSION } from "./types";

function emptyIndex(): CirclesIndexStoreV1 {
  return {
    schemaVersion: CIRCLES_SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
    circles: {},
  };
}

export function loadCirclesIndex(): CirclesIndexStoreV1 {
  try {
    const raw = secureGetItemSync(CIRCLES_INDEX_STORE_KEY);
    if (!raw) return emptyIndex();
    const parsed = safeJsonParse<CirclesIndexStoreV1>(raw, { maxBytes: 500_000 });
    if (parsed.schemaVersion !== CIRCLES_SCHEMA_VERSION) return emptyIndex();
    return parsed;
  } catch {
    return emptyIndex();
  }
}

export function saveCirclesIndex(index: CirclesIndexStoreV1): void {
  index.updatedAt = new Date().toISOString();
  secureSetItemSync(CIRCLES_INDEX_STORE_KEY, JSON.stringify(index));
}

export function getCircleByCode(code: string): CapitalCircle | null {
  const normalized = code.trim().toUpperCase();
  return loadCirclesIndex().circles[normalized] ?? null;
}

export function upsertCircle(circle: CapitalCircle): CapitalCircle {
  const index = loadCirclesIndex();
  index.circles[circle.code] = circle;
  saveCirclesIndex(index);
  return circle;
}

export function deleteCircle(code: string): void {
  const index = loadCirclesIndex();
  delete index.circles[code.trim().toUpperCase()];
  saveCirclesIndex(index);
}

export function getActiveCircleCode(): string | null {
  try {
    const code = secureGetItemSync(CIRCLES_ACTIVE_STORE_KEY);
    return code ? code.trim().toUpperCase() : null;
  } catch {
    return null;
  }
}

export function setActiveCircleCode(code: string | null): void {
  if (!code) secureRemoveItem(CIRCLES_ACTIVE_STORE_KEY);
  else secureSetItemSync(CIRCLES_ACTIVE_STORE_KEY, code.trim().toUpperCase());
}

export function getActiveCircle(): CapitalCircle | null {
  const code = getActiveCircleCode();
  if (!code) return null;
  return getCircleByCode(code);
}

export function listLocalCircles(): CapitalCircle[] {
  return Object.values(loadCirclesIndex().circles).sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
  );
}

export function exportCircleJson(circle: CapitalCircle): string {
  return JSON.stringify(circle, null, 2);
}

export function sanitizeCircleText(text: string, maxLen: number): string {
  return sanitizePlainText(text, maxLen);
}

export function randomCircleCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  let out = "";
  for (let i = 0; i < 6; i++) {
    out += alphabet[bytes[i]! % alphabet.length]!;
  }
  return out;
}

export function newMemberId(): string {
  return `cm_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function newShareId(): string {
  return `sh_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function newReactionId(): string {
  return `rx_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}
