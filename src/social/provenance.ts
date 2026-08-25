import type { SocialProvenance, SocialProvenanceSource } from "./types";

/** Deterministic JSON for hashing — keys sorted recursively. */
export function stableStringify(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((v) => stableStringify(v)).join(",")}]`;
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${stableStringify(obj[k])}`).join(",")}}`;
}

/** 16-hex content fingerprint — browser Web Crypto with test fallback. */
export async function computeContentHash(payload: unknown): Promise<string> {
  const canonical = stableStringify(payload);

  if (typeof globalThis.crypto !== "undefined" && globalThis.crypto.subtle) {
    const buf = new TextEncoder().encode(canonical);
    const digest = await globalThis.crypto.subtle.digest("SHA-256", buf);
    return hexFromBuffer(digest).slice(0, 16);
  }

  return syncHashFallback(canonical);
}

/** Sync hash for unit tests when subtle crypto unavailable. */
export function computeContentHashSync(payload: unknown): string {
  return syncHashFallback(stableStringify(payload));
}

function hexFromBuffer(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function syncHashFallback(text: string): string {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, "0").repeat(2).slice(0, 16);
}

export function createProvenance(
  source: SocialProvenanceSource,
  opts?: {
    contentHash?: string;
    originalCreatorId?: string;
    importNote?: string;
  },
): SocialProvenance {
  return {
    source,
    contentHash: opts?.contentHash,
    originalCreatorId: opts?.originalCreatorId,
    importNote: opts?.importNote,
  };
}
