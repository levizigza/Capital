import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  createCircle,
  joinCircle,
  leaveCircle,
  shareScenarioToCircle,
  addCircleReaction,
  setMemberRole,
  transferCircleOwnership,
  roleHasPermission,
  getCircleByCode,
} from "@/circles";
import { appendPublishedVersion } from "@/scenarioBuilder/provenance/store";
import type { ScenarioPublishedVersion } from "@/scenarioBuilder/provenance/types";

vi.mock("@/circles/flags", () => ({
  capitalCirclesEnabled: () => true,
}));

function setupStorage() {
  const store = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, value),
    removeItem: (key: string) => store.delete(key),
    clear: () => store.clear(),
  });
  return store;
}

function mockVersion(versionId = "cr_scn_test_v1"): ScenarioPublishedVersion {
  return {
    creatorId: "cr_alice",
    creationId: "cr_scn_test",
    versionId,
    parentVersionId: null,
    remixSourceId: null,
    remixCreatorId: null,
    createdAt: new Date().toISOString(),
    publishedAt: new Date().toISOString(),
    changeSummary: "Test",
    visibility: "public",
    moderationStatus: "approved",
    snapshot: {
      templateId: "first_apartment",
      title: "Test Scenario",
      description: "A test scenario for circles",
      icon: "🏠",
      characterName: "Alex",
      primitives: [],
      parameters: {
        characterGoal: "learn_budgeting",
        characterName: "Alex",
        dependents: 0,
        monthlySalary: 3000,
        monthlyHousing: 900,
        startingCash: 500,
        startingDebt: 0,
        debtInterestRate: 0.18,
        economyHealth: 0.5,
        eventProbabilityScale: 1,
        expenses: [],
      },
    },
    sourceDraftId: "draft_test",
    versionNumber: 1,
  };
}

describe("Capital Circles v1", () => {
  beforeEach(() => {
    setupStorage();
    appendPublishedVersion(mockVersion());
  });

  it("creates a circle with owner role", () => {
    const result = createCircle({
      name: "Econ Class 9B",
      kind: "classroom",
      ownerName: "Teacher Kim",
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.members).toHaveLength(1);
    expect(result.data.members[0]?.role).toBe("owner");
    expect(result.data.code).toMatch(/^[A-Z0-9]{6}$/);
  });

  it("joins a circle by invite code", () => {
    const created = createCircle({ name: "Friends", kind: "friends", ownerName: "Alex" });
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const joined = joinCircle({ code: created.data.code, memberName: "Jordan" });
    expect(joined.ok).toBe(true);
    if (!joined.ok) return;
    expect(joined.data.members).toHaveLength(2);
  });

  it("enforces role permissions for sharing", () => {
    const created = createCircle({ name: "Club", kind: "investing_club", ownerName: "Owner" });
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    joinCircle({ code: created.data.code, memberName: "Viewer", role: "viewer" });
    const circle = getCircleByCode(created.data.code)!;
    const viewer = circle.members.find((m) => m.name === "Viewer")!;

    expect(roleHasPermission(viewer.role, "circle.share_scenario")).toBe(false);
    expect(roleHasPermission(viewer.role, "circle.react")).toBe(false);

    const share = shareScenarioToCircle({
      circleCode: circle.code,
      memberId: viewer.id,
      versionId: "cr_scn_test_v1",
      creationId: "cr_scn_test",
      title: "Test Scenario",
    });
    expect(share.ok).toBe(false);
  });

  it("shares a scenario and adds structured reactions", () => {
    const created = createCircle({ name: "Creators", kind: "creator_community", ownerName: "Sam" });
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const owner = created.data.members[0]!;
    const share = shareScenarioToCircle({
      circleCode: created.data.code,
      memberId: owner.id,
      versionId: "cr_scn_test_v1",
      creationId: "cr_scn_test",
      title: "Test Scenario",
      note: "Try this one",
    });
    expect(share.ok).toBe(true);
    if (!share.ok) return;

    joinCircle({ code: created.data.code, memberName: "Riley" });
    const circle = getCircleByCode(created.data.code)!;
    const member = circle.members.find((m) => m.name === "Riley")!;

    const reaction = addCircleReaction({
      circleCode: circle.code,
      memberId: member.id,
      shareId: share.data.id,
      reaction: "learned_something",
    });
    expect(reaction.ok).toBe(true);
  });

  it("blocks owner leave until ownership transfer", () => {
    const created = createCircle({ name: "Family", kind: "family", ownerName: "Parent" });
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    joinCircle({ code: created.data.code, memberName: "Kid" });
    const circle = getCircleByCode(created.data.code)!;
    const owner = circle.members.find((m) => m.role === "owner")!;
    const kid = circle.members.find((m) => m.name === "Kid")!;

    const blocked = leaveCircle(circle.code, owner.id);
    expect(blocked.ok).toBe(false);

    transferCircleOwnership(circle.code, owner.id, kid.id);
    const after = getCircleByCode(circle.code)!;
    const newOwner = after.members.find((m) => m.id === kid.id)!;
    expect(newOwner.role).toBe("owner");

    const left = leaveCircle(circle.code, owner.id);
    expect(left.ok).toBe(true);
  });

  it("allows owner to set member roles", () => {
    const created = createCircle({ name: "Class", kind: "classroom", ownerName: "Teacher" });
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    joinCircle({ code: created.data.code, memberName: "Helper" });
    const circle = getCircleByCode(created.data.code)!;
    const owner = circle.members.find((m) => m.role === "owner")!;
    const helper = circle.members.find((m) => m.name === "Helper")!;

    const updated = setMemberRole(circle.code, owner.id, helper.id, "moderator");
    expect(updated.ok).toBe(true);
    if (!updated.ok) return;
    expect(updated.data.members.find((m) => m.id === helper.id)?.role).toBe("moderator");
    expect(roleHasPermission("moderator", "circle.invite")).toBe(true);
  });
});
