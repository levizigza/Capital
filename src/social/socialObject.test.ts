import { describe, expect, it, beforeEach, afterEach, vi } from "vitest";

import type { DecisionTimeline } from "@/islands/decisionTimeline";
import type { VibeLevel } from "@/islands/studio/levelSchema";
import type { FamilyRoom } from "@/islands/familyRoom";

import {
  createCreatorObject,
  createWorldObject,
  createScenarioObject,
  createRunObject,
  createDecisionObject,
  createEventObject,
  bumpSocialObjectVersion,
  createRemixSource,
} from "./create";
import {
  validateParentKinds,
  isValidHierarchy,
  collectAncestorIds,
} from "./hierarchy";
import { parseSocialObject, parseSocialObjectStore, SocialObjectSchema } from "./schema";
import { computeContentHashSync, stableStringify } from "./provenance";
import { createSocialObjectId, parseSocialObjectKind } from "./ids";
import { defaultOwnerPermissions, defaultAudiencePermissions } from "./permissions";
import { migrateSocialObjectStore, emptyStoreV1 } from "./migrations/index";
import {
  loadSocialObjectStore,
  upsertSocialObject,
  getSocialObject,
  querySocialObjectsByParent,
  findByLegacyRef,
  resetSocialObjectStoreForTests,
  ensureDeviceCreator,
} from "./store";
import {
  socialObjectFromVibeLevel,
  socialObjectFromDecisionTimeline,
  socialObjectFromFamilyRoom,
  remixScenarioObject,
} from "./adapters/legacy";

describe("social object ids", () => {
  it("creates prefixed stable ids", () => {
    const id = createSocialObjectId("scenario");
    expect(id.startsWith("sc_")).toBe(true);
    expect(parseSocialObjectKind(id)).toBe("scenario");
  });
});

describe("hierarchy validation", () => {
  it("accepts valid creator → world → scenario → run → decision → event chain", () => {
    const creator = createCreatorObject({ displayName: "Sam" });
    const world = createWorldObject(
      { name: "Coincraft Cove", islandId: "coincraft_cove" },
      { ownerId: creator.id, creatorId: creator.id },
    );
    const scenario = createScenarioObject(
      { title: "Jar Take", tags: ["spine"] },
      { ownerId: creator.id, worldId: world.id },
    );
    const run = createRunObject(
      { startedAt: new Date().toISOString() },
      { ownerId: creator.id, scenarioId: scenario.id },
    );
    const decision = createDecisionObject(
      { chosenLabel: "Take", chosenIndex: 0, alternatives: ["Wait"] },
      { ownerId: creator.id, runId: run.id },
    );
    const event = createEventObject(
      { eventTitle: "Harbor felt that" },
      { ownerId: creator.id, parentId: decision.id, parentKind: "decision" },
    );

    for (const obj of [creator, world, scenario, run, decision, event]) {
      expect(isValidHierarchy(obj)).toBe(true);
    }
  });

  it("rejects scenario without world parent", () => {
    const creator = createCreatorObject({ displayName: "Sam" });
    const bad = createScenarioObject(
      { title: "Orphan", tags: [] },
      { ownerId: creator.id, worldId: "wo_missing" },
    );
    bad.parents = [];
    expect(validateParentKinds(bad).some((v) => v.code === "missing_required_parent")).toBe(
      true,
    );
  });
});

describe("envelope fields", () => {
  it("includes all required social fields on every kind", () => {
    const creator = createCreatorObject({ displayName: "Voyager" });
    expect(creator.ownerId).toBe(creator.id);
    expect(creator.version).toBe(1);
    expect(creator.provenance.contentHash).toBeTruthy();
    expect(creator.permissions.canShare).toBe(true);
    expect(creator.share.shareCount).toBe(0);
    expect(creator.moderation.status).toBe("draft");
    expect(SocialObjectSchema.safeParse(creator).success).toBe(true);
  });

  it("bumps version and content hash on edit", () => {
    const creator = createCreatorObject({ displayName: "A" });
    const next = bumpSocialObjectVersion({
      ...creator,
      body: { ...creator.body, displayName: "B" },
    });
    expect(next.version).toBe(2);
    expect(next.provenance.contentHash).not.toBe(creator.provenance.contentHash);
  });
});

describe("remix source", () => {
  it("builds ancestor chain from parent", () => {
    const creator = createCreatorObject({ displayName: "Sam" });
    const world = createWorldObject(
      { name: "Harbor" },
      { ownerId: creator.id, creatorId: creator.id },
    );
    const parent = createScenarioObject(
      { title: "Original", tags: [] },
      { ownerId: creator.id, worldId: world.id },
    );
    const remix = remixScenarioObject(parent, { title: "Fork" }, creator.id);
    expect(remix.remixSource?.parentObjectId).toBe(parent.id);
    expect(remix.remixSource?.remixChain).toContain(parent.id);
    expect(remix.provenance.source).toBe("remixed");
    expect(collectAncestorIds(remix)).toContain(world.id);
  });
});

describe("permissions defaults", () => {
  it("restricts public audience remix on private decisions", () => {
    const perms = defaultAudiencePermissions("public", "decision");
    expect(perms.canView).toBe(true);
    expect(perms.canRemix).toBe(false);
  });

  it("allows owner full control on private scenarios", () => {
    const perms = defaultOwnerPermissions("scenario", "private");
    expect(perms.canEdit).toBe(true);
    expect(perms.canRemix).toBe(true);
  });
});

describe("provenance hash", () => {
  it("stableStringify is order-independent", () => {
    const a = stableStringify({ z: 1, a: 2 });
    const b = stableStringify({ a: 2, z: 1 });
    expect(a).toBe(b);
    expect(computeContentHashSync({ a: 2, z: 1 })).toBe(computeContentHashSync({ z: 1, a: 2 }));
  });
});

describe("store migrations", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", createMockStorage());
    resetSocialObjectStoreForTests();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    resetSocialObjectStoreForTests();
  });

  it("migrates v0 (missing) to v1 empty store", () => {
    const result = migrateSocialObjectStore(null);
    expect(result.fromVersion).toBe(0);
    expect(result.toVersion).toBe(1);
    expect(result.migrated).toBe(true);
    expect(result.store.schemaVersion).toBe(1);
  });

  it("persists and reloads objects", () => {
    const creator = ensureDeviceCreator("Test Voyager");
    expect(creator.kind).toBe("creator");

    const world = createWorldObject(
      { name: "Cove" },
      { ownerId: creator.id, creatorId: creator.id },
    );
    const upsert = upsertSocialObject(world);
    expect(upsert.ok).toBe(true);

    const loaded = getSocialObject(world.id);
    expect(loaded?.body.name).toBe("Cove");
    expect(parseSocialObjectStore(loadSocialObjectStore()).objects[world.id]).toBeTruthy();
  });

  it("queries by parent id", () => {
    const creator = ensureDeviceCreator("Parent");
    const world = createWorldObject(
      { name: "W" },
      { ownerId: creator.id, creatorId: creator.id },
    );
    upsertSocialObject(world);
    const scenario = createScenarioObject(
      { title: "S", tags: [] },
      { ownerId: creator.id, worldId: world.id },
    );
    upsertSocialObject(scenario);

    const children = querySocialObjectsByParent(world.id);
    expect(children.some((c) => c.kind === "scenario")).toBe(true);
  });
});

describe("legacy adapters", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", createMockStorage());
    resetSocialObjectStoreForTests();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    resetSocialObjectStoreForTests();
  });

  it("wraps VibeLevel without mutating source", () => {
    const creator = ensureDeviceCreator("Author");
    const world = createWorldObject(
      { name: "Studio World" },
      { ownerId: creator.id, creatorId: creator.id },
    );
    upsertSocialObject(world);

    const level: VibeLevel = {
      id: "community_test",
      title: "My Vault",
      description: "Fun",
      author: "Legacy Author",
      template: "explorable-puzzle",
      icon: "🗺️",
      tags: ["community"],
      createdAt: new Date().toISOString(),
      plays: 0,
      likes: 0,
    };

    const scenario = socialObjectFromVibeLevel(level, {
      ownerId: creator.id,
      worldId: world.id,
    });
    expect(scenario.kind).toBe("scenario");
    expect(scenario.legacyRef).toEqual({ system: "vibe_level", id: "community_test" });
    expect(level.author).toBe("Legacy Author");

    upsertSocialObject(scenario);
    const again = socialObjectFromVibeLevel(level, {
      ownerId: creator.id,
      worldId: world.id,
    });
    expect(again.id).toBe(scenario.id);
  });

  it("wraps DecisionTimeline into run + decisions", () => {
    const creator = ensureDeviceCreator("Player");
    const world = createWorldObject(
      { name: "Paycheck" },
      { ownerId: creator.id, creatorId: creator.id },
    );
    upsertSocialObject(world);
    const scenario = createScenarioObject(
      { title: "Board", tags: [] },
      { ownerId: creator.id, worldId: world.id },
    );
    upsertSocialObject(scenario);

    const timeline: DecisionTimeline = {
      id: "tl_test_1",
      startedAt: new Date().toISOString(),
      completedAt: new Date().toISOString(),
      context: {
        islandId: "paycheck",
        islandName: "Paycheck",
        minigameId: "mg_board",
        minigameName: "Board",
      },
      success: true,
      entries: [
        {
          timestamp: new Date().toISOString(),
          context: { minigameId: "mg_board" },
          action: {
            eventTitle: "Deal",
            chosenLabel: "Commit A",
            chosenIndex: 0,
          },
          alternatives: ["Commit B", "Wait"],
          stateDiff: "+$10",
          explanation: "Income asset",
        },
      ],
    };

    const { run, decisions } = socialObjectFromDecisionTimeline(timeline, {
      ownerId: creator.id,
      scenarioId: scenario.id,
    });
    expect(run.kind).toBe("run");
    expect(run.legacyRef?.id).toBe("tl_test_1");
    expect(decisions).toHaveLength(1);
    expect(decisions[0]?.kind).toBe("decision");
  });

  it("wraps FamilyRoom as circle", () => {
    const creator = ensureDeviceCreator("Host");
    const room: FamilyRoom = {
      code: "ABCDEF",
      name: "Our Harbor",
      createdAt: new Date().toISOString(),
      hostId: "m_host",
      members: [{ id: "m_host", name: "Host", joinedAt: new Date().toISOString() }],
      pinnedLevelIds: ["lvl_1"],
    };

    const circle = socialObjectFromFamilyRoom(room, {
      ownerId: creator.id,
      creatorId: creator.id,
    });
    expect(circle.kind).toBe("circle");
    expect(circle.body.inviteCode).toBe("ABCDEF");
    upsertSocialObject(circle);
    expect(findByLegacyRef("family_room", "ABCDEF")?.id).toBe(circle.id);
  });
});

function createMockStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (k: string) => map.get(k) ?? null,
    key: (i: number) => [...map.keys()][i] ?? null,
    removeItem: (k: string) => {
      map.delete(k);
    },
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
  };
}
