import type { ScenarioPublishedVersion } from "./types";

export type AncestryNode = {
  versionId: string;
  versionNumber: number;
  parentVersionId: string | null;
  remixSourceId: string | null;
  remixCreatorId: string | null;
  publishedAt: string;
};

/** Walk parentVersionId chain — root has null parent. */
export function buildAncestryChain(
  versionId: string,
  versions: ScenarioPublishedVersion[],
): AncestryNode[] {
  const byId = new Map(versions.map((v) => [v.versionId, v]));
  const chain: AncestryNode[] = [];
  let current = byId.get(versionId);
  const seen = new Set<string>();

  while (current) {
    if (seen.has(current.versionId)) {
      throw new Error(`Cycle detected in version ancestry at ${current.versionId}.`);
    }
    seen.add(current.versionId);
    chain.push({
      versionId: current.versionId,
      versionNumber: current.versionNumber,
      parentVersionId: current.parentVersionId,
      remixSourceId: current.remixSourceId,
      remixCreatorId: current.remixCreatorId,
      publishedAt: current.publishedAt,
    });
    if (!current.parentVersionId) break;
    current = byId.get(current.parentVersionId);
    if (!current && chain[chain.length - 1]?.parentVersionId) {
      throw new Error(`Broken reference: parent version ${chain[chain.length - 1]?.parentVersionId} not found.`);
    }
  }

  return chain;
}

export function resolveRemixAttribution(version: ScenarioPublishedVersion): {
  remixSourceId: string | null;
  remixCreatorId: string | null;
  isRemix: boolean;
} {
  return {
    remixSourceId: version.remixSourceId,
    remixCreatorId: version.remixCreatorId,
    isRemix: Boolean(version.remixSourceId),
  };
}

/** Remix attribution persists on edits — carry forward from parent or draft provenance. */
export function inheritRemixProvenance(opts: {
  parentVersion: ScenarioPublishedVersion | null;
  draftRemixSourceId?: string | null;
  draftRemixCreatorId?: string | null;
}): { remixSourceId: string | null; remixCreatorId: string | null } {
  if (opts.draftRemixSourceId) {
    return {
      remixSourceId: opts.draftRemixSourceId,
      remixCreatorId: opts.draftRemixCreatorId ?? null,
    };
  }
  if (opts.parentVersion) {
    return {
      remixSourceId: opts.parentVersion.remixSourceId ?? opts.parentVersion.versionId,
      remixCreatorId: opts.parentVersion.remixCreatorId ?? opts.parentVersion.creatorId,
    };
  }
  return { remixSourceId: null, remixCreatorId: null };
}

export function formatVersionLabel(version: ScenarioPublishedVersion): string {
  return `${version.snapshot.title} · v${version.versionNumber} (${version.versionId})`;
}

export function formatRemixAttributionLine(version: ScenarioPublishedVersion): string | null {
  if (!version.remixSourceId) return null;
  return `Remixed from version ${version.remixSourceId}${
    version.remixCreatorId ? ` by ${version.remixCreatorId}` : ""
  }.`;
}

export function validateAncestry(
  version: Pick<ScenarioPublishedVersion, "versionId" | "parentVersionId" | "creationId" | "versionNumber">,
  versions: ScenarioPublishedVersion[],
): { ok: true } | { ok: false; message: string } {
  if (version.versionNumber === 1) {
    if (version.parentVersionId !== null) {
      return { ok: false, message: "Version 1 cannot have a parentVersionId." };
    }
    return { ok: true };
  }

  if (!version.parentVersionId) {
    return { ok: false, message: `Version ${version.versionNumber} requires parentVersionId.` };
  }

  const parent = versions.find((v) => v.versionId === version.parentVersionId);
  if (!parent) {
    return { ok: false, message: `Parent version ${version.parentVersionId} not found.` };
  }
  if (parent.creationId !== version.creationId) {
    return { ok: false, message: "parentVersionId must belong to the same creationId lineage." };
  }
  if (parent.versionNumber !== version.versionNumber - 1) {
    return { ok: false, message: "parentVersionId must point to the immediately prior version." };
  }

  return { ok: true };
}
