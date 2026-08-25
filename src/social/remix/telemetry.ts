import { analytics } from "@/islands/analytics";

import type { RemixScenarioRecord } from "./types";

export async function trackRemixCreated(record: RemixScenarioRecord): Promise<void> {
  await analytics.track("remix_created", remixPayload(record));
}

export async function trackRemixModified(record: RemixScenarioRecord): Promise<void> {
  await analytics.track("remix_modified", remixPayload(record));
}

function remixPayload(record: RemixScenarioRecord): Record<string, unknown> {
  return {
    scenarioId: record.scenarioId,
    levelId: record.levelId,
    originalScenarioId: record.lineage.originalScenarioId,
    originalCreatorId: record.lineage.originalCreatorId,
    remixDepth: record.lineage.remixDepth,
    version: record.lineage.version,
    creatorTier: record.lineage.creatorTier,
    changedParameterKeys: Object.keys(record.lineage.changedParameters),
  };
}
