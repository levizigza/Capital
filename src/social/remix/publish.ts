import type { VibeLevel } from "@/islands/studio/levelSchema";
import type { RemixScenarioRecord } from "./types";
import { ensureDeviceCreator } from "../store";
import { socialObjectFromVibeLevel } from "../adapters/legacy";
import { upsertSocialObject, querySocialObjectsByKind } from "../store";
import { createWorldObject } from "../create";

function ensureStudioWorld(creatorId: string) {
  const existing = querySocialObjectsByKind("world").find(
    (w) => w.body.name === "VibeCode Studio",
  );
  if (existing) return existing;

  const world = createWorldObject(
    {
      name: "VibeCode Studio",
      description: "Community scenario remix world",
      themeId: "studio",
    },
    {
      ownerId: creatorId,
      creatorId,
      visibility: "public",
      shareTitle: "VibeCode Studio",
      shareable: true,
      provenanceSource: "system",
    },
  );
  upsertSocialObject(world);
  return world;
}

/** Persist social scenario envelope when publishing or remixing a level. */
export function publishRemixScenarioToSocial(
  level: VibeLevel,
  record: RemixScenarioRecord | undefined,
  displayName: string,
): void {
  const creator = ensureDeviceCreator(displayName);
  const world = ensureStudioWorld(creator.id);
  const scenario = socialObjectFromVibeLevel(level, {
    ownerId: creator.id,
    worldId: world.id,
    visibility: record?.approved ? "public" : "unlisted",
  });

  if (!record || record.lineage.creatorTier !== "remix") {
    upsertSocialObject(scenario);
    return;
  }

  upsertSocialObject({
    ...scenario,
    provenance: { ...scenario.provenance, source: "remixed" },
    remixSource: {
      parentObjectId: record.lineage.originalScenarioId,
      parentKind: "scenario",
      remixChain: [record.lineage.originalScenarioId],
      forkedAt: record.createdAt,
    },
  });
}
