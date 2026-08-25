/**
 * Adapters — wrap existing Capital artifacts as SocialObjects without mutating legacy JSON.
 * Callers opt in; VibeLevel / DecisionTimeline / FamilyRoom schemas stay unchanged.
 */

import type { ScenarioEvent } from "@/content/events/types";
import type { DecisionEntry, DecisionTimeline } from "@/islands/decisionTimeline";
import type { IslandDefinition } from "@/islands/types";
import type { VibeLevel } from "@/islands/studio/levelSchema";
import type { FamilyRoom } from "@/islands/familyRoom";
import type { HarborScar } from "@/islands/worldMemory";

import {
  createCircleObject,
  createDecisionObject,
  createEventObject,
  createRemixSource,
  createRunObject,
  createScenarioObject,
  createWorldObject,
} from "../create";
import type { SocialObject, SocialVisibility } from "../types";
import { computeContentHashSync } from "../provenance";
import { findByLegacyRef } from "../store";

type AdapterOpts = {
  ownerId: string;
  visibility?: SocialVisibility;
  creatorId?: string;
  worldId?: string;
  scenarioId?: string;
  runId?: string;
};

export function socialObjectFromVibeLevel(
  level: VibeLevel,
  opts: AdapterOpts & { worldId: string },
): SocialObject {
  const existing = findByLegacyRef("vibe_level", level.id);
  if (existing && existing.kind === "scenario") return existing;

  return createScenarioObject(
    {
      title: level.title,
      description: level.description,
      template: level.template,
      tags: level.tags,
    },
    {
      ownerId: opts.ownerId,
      worldId: opts.worldId,
      visibility: opts.visibility ?? "unlisted",
      shareTitle: level.title,
      shareDescription: level.description,
      shareable: true,
      provenanceSource: "legacy",
      contentHash: computeContentHashSync(level),
      legacyRef: { system: "vibe_level", id: level.id },
    },
  );
}

export function socialObjectFromIslandDefinition(
  island: IslandDefinition,
  opts: AdapterOpts & { creatorId: string },
): SocialObject {
  const existing = findByLegacyRef("island_definition", island.id);
  if (existing && existing.kind === "world") return existing;

  return createWorldObject(
    {
      islandId: island.id,
      name: island.name,
      description: island.description,
      themeId: island.themeId,
    },
    {
      ownerId: opts.ownerId,
      creatorId: opts.creatorId,
      visibility: opts.visibility ?? "public",
      shareTitle: island.name,
      shareDescription: island.description,
      shareable: false,
      provenanceSource: "system",
      legacyRef: { system: "island_definition", id: island.id },
    },
  );
}

export function socialObjectFromScenarioEvent(
  event: ScenarioEvent,
  opts: AdapterOpts & { worldId: string },
): SocialObject {
  const existing = findByLegacyRef("scenario_event", event.id);
  if (existing && existing.kind === "scenario") return existing;

  return createScenarioObject(
    {
      title: typeof event.title === "string" ? event.title : "Scenario",
      description: typeof event.prompt === "string" ? event.prompt : undefined,
      scenarioEventId: event.id,
      tags: event.tags,
    },
    {
      ownerId: opts.ownerId,
      worldId: opts.worldId,
      visibility: opts.visibility ?? "public",
      shareable: false,
      provenanceSource: "system",
      legacyRef: { system: "scenario_event", id: event.id },
    },
  );
}

export function socialObjectFromDecisionTimeline(
  timeline: DecisionTimeline,
  opts: AdapterOpts & { scenarioId: string },
): { run: SocialObject; decisions: SocialObject[] } {
  const existing = findByLegacyRef("decision_timeline", timeline.id);
  if (existing && existing.kind === "run") {
    return {
      run: existing,
      decisions: [],
    };
  }

  const run = createRunObject(
    {
      startedAt: timeline.startedAt,
      completedAt: timeline.completedAt,
      success: timeline.success,
      score: timeline.score,
      islandId: timeline.context.islandId,
      questId: timeline.context.questId,
      minigameId: timeline.context.minigameId,
    },
    {
      ownerId: opts.ownerId,
      scenarioId: opts.scenarioId,
      visibility: opts.visibility ?? "private",
      shareTitle: timeline.context.minigameName,
      shareable: false,
      provenanceSource: "legacy",
      legacyRef: { system: "decision_timeline", id: timeline.id },
    },
  );

  const decisions = timeline.entries.map((entry) =>
    socialObjectFromDecisionEntry(entry, {
      ownerId: opts.ownerId,
      runId: run.id,
      visibility: opts.visibility ?? "private",
    }),
  );

  return { run, decisions };
}

export function socialObjectFromDecisionEntry(
  entry: DecisionEntry,
  opts: AdapterOpts & { runId: string },
): SocialObject {
  return createDecisionObject(
    {
      chosenLabel: entry.action.chosenLabel,
      chosenIndex: entry.action.chosenIndex,
      alternatives: entry.alternatives,
      eventTitle: entry.action.eventTitle,
      explanation: entry.explanation,
      stateDiff: entry.stateDiff,
    },
    {
      ownerId: opts.ownerId,
      runId: opts.runId,
      visibility: opts.visibility ?? "private",
      shareable: false,
      provenanceSource: "authored",
    },
  );
}

export function socialObjectFromFamilyRoom(
  room: FamilyRoom,
  opts: AdapterOpts & { creatorId: string },
): SocialObject {
  const existing = findByLegacyRef("family_room", room.code);
  if (existing && existing.kind === "circle") return existing;

  return createCircleObject(
    {
      name: room.name,
      inviteCode: room.code,
      memberIds: room.members.map((m) => m.id),
      pinnedObjectIds: room.pinnedLevelIds,
    },
    {
      ownerId: opts.ownerId,
      creatorId: opts.creatorId,
      visibility: opts.visibility ?? "circle",
      shareTitle: room.name,
      shareable: false,
      provenanceSource: "legacy",
      legacyRef: { system: "family_room", id: room.code },
    },
  );
}

export function socialObjectFromHarborScarEvent(
  scar: HarborScar,
  opts: AdapterOpts & { decisionId: string },
): SocialObject {
  const existing = findByLegacyRef("harbor_scar", scar.id);
  if (existing && existing.kind === "event") return existing;

  return createEventObject(
    {
      eventTitle: scar.label,
      eventId: scar.id,
      economicKind: "dialogue",
    },
    {
      ownerId: opts.ownerId,
      parentId: opts.decisionId,
      parentKind: "decision",
      visibility: opts.visibility ?? "circle",
      shareTitle: scar.label,
      shareable: true,
      provenanceSource: "system",
      legacyRef: { system: "harbor_scar", id: scar.id },
    },
  );
}

/** Fork a scenario social object with remix lineage — does not mutate parent. */
export function remixScenarioObject(
  parent: Extract<SocialObject, { kind: "scenario" }>,
  bodyOverrides: Partial<Extract<SocialObject, { kind: "scenario" }>["body"]>,
  ownerId: string,
): Extract<SocialObject, { kind: "scenario" }> {
  const worldParent = parent.parents.find((p) => p.kind === "world");
  if (!worldParent) {
    throw new Error("Scenario remix requires world parent");
  }

  const body = { ...parent.body, ...bodyOverrides };
  return createScenarioObject(body, {
    ownerId,
    worldId: worldParent.id,
    visibility: parent.visibility,
    shareTitle: body.title,
    shareDescription: body.description,
    shareable: true,
    provenanceSource: "remixed",
    remixSource: createRemixSource(parent),
    contentHash: computeContentHashSync(body),
  });
}
