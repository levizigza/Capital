import { parseCapitalCircleImport } from "@/security/schemas";
import { getPlayRecord, getPublishedVersion } from "@/scenarioBuilder/provenance/store";
import {
  assignableRoles,
  canManageMember,
  roleHasPermission,
} from "./permissions";
import {
  deleteCircle,
  exportCircleJson,
  getActiveCircle,
  getCircleByCode,
  listLocalCircles,
  newMemberId,
  newReactionId,
  newShareId,
  randomCircleCode,
  sanitizeCircleText,
  setActiveCircleCode,
  upsertCircle,
} from "./store";
import type {
  AddCircleReactionInput,
  CapitalCircle,
  CircleKind,
  CircleMember,
  CircleOperationResult,
  CircleReaction,
  CircleReactionKind,
  CircleRole,
  CircleSharedItem,
  CreateCircleInput,
  JoinCircleInput,
  SharePlayRunToCircleInput,
  ShareScenarioToCircleInput,
} from "./types";

const MAX_MEMBERS = 32;
const MAX_SHARED = 50;
const MAX_REACTIONS = 200;

function fail<T = void>(code: string, message: string): CircleOperationResult<T> {
  return { ok: false, code, message };
}

function ok<T>(data: T): CircleOperationResult<T> {
  return { ok: true, data };
}

function findMember(circle: CapitalCircle, memberId: string): CircleMember | null {
  return circle.members.find((m) => m.id === memberId) ?? null;
}

function persist(circle: CapitalCircle): CapitalCircle {
  return upsertCircle(circle);
}

function requirePermission(
  circle: CapitalCircle,
  memberId: string,
  permission: Parameters<typeof roleHasPermission>[1],
): CircleOperationResult<CircleMember> {
  const member = findMember(circle, memberId);
  if (!member) return fail("not_member", "You are not a member of this circle.");
  if (!roleHasPermission(member.role, permission)) {
    return fail("forbidden", "Your role cannot perform this action.");
  }
  return ok(member);
}

/** Create a new circle — creator becomes owner. */
export function createCircle(input: CreateCircleInput): CircleOperationResult<CapitalCircle> {
  const name = sanitizeCircleText(input.name, 80) || "My Circle";
  const ownerName = sanitizeCircleText(input.ownerName, 64) || "Host";
  const ownerId = newMemberId();
  const code = randomCircleCode();

  const circle: CapitalCircle = {
    code,
    name,
    kind: input.kind,
    createdAt: new Date().toISOString(),
    ownerId,
    members: [
      {
        id: ownerId,
        name: ownerName,
        role: "owner",
        joinedAt: new Date().toISOString(),
      },
    ],
    sharedItems: [],
    reactions: [],
  };

  persist(circle);
  setActiveCircleCode(code);
  return ok(circle);
}

/** Join via invite code — default role member. */
export function joinCircle(input: JoinCircleInput): CircleOperationResult<CapitalCircle> {
  const normalized = input.code.trim().toUpperCase();
  if (!/^[A-Z0-9]{6}$/.test(normalized)) {
    return fail("invalid_code", "Invite code must be 6 letters or numbers.");
  }

  const circle = getCircleByCode(normalized);
  if (!circle) return fail("not_found", "No circle found for that invite code.");

  const name = sanitizeCircleText(input.memberName, 64) || "Voyager";
  const existing = circle.members.find((m) => m.name.toLowerCase() === name.toLowerCase());
  if (existing) {
    setActiveCircleCode(normalized);
    return ok(circle);
  }

  if (circle.members.length >= MAX_MEMBERS) {
    return fail("full", "This circle is full.");
  }

  const role: CircleRole = input.role && input.role !== "owner" ? input.role : "member";
  circle.members.push({
    id: newMemberId(),
    name,
    role,
    joinedAt: new Date().toISOString(),
  });

  const saved = persist(circle);
  setActiveCircleCode(normalized);
  return ok(saved);
}

/** Leave circle — owner must transfer ownership first if other members remain. */
export function leaveCircle(circleCode: string, memberId: string): CircleOperationResult<void> {
  const circle = getCircleByCode(circleCode);
  if (!circle) return fail("not_found", "Circle not found.");

  const member = findMember(circle, memberId);
  if (!member) return fail("not_member", "You are not a member of this circle.");

  if (member.role === "owner" && circle.members.length > 1) {
    return fail(
      "owner_must_transfer",
      "Transfer ownership to another member before leaving, or remove other members first.",
    );
  }

  circle.members = circle.members.filter((m) => m.id !== memberId);

  if (circle.members.length === 0) {
    deleteCircle(circle.code);
    if (getActiveCircle()?.code === circle.code) setActiveCircleCode(null);
    return ok(undefined);
  }

  persist(circle);
  if (getActiveCircle()?.code === circle.code && memberId === member.id) {
    setActiveCircleCode(null);
  }
  return ok(undefined);
}

/** Owner assigns a new role to a member. */
export function setMemberRole(
  circleCode: string,
  actorMemberId: string,
  targetMemberId: string,
  newRole: CircleRole,
): CircleOperationResult<CapitalCircle> {
  const circle = getCircleByCode(circleCode);
  if (!circle) return fail("not_found", "Circle not found.");

  const actor = findMember(circle, actorMemberId);
  if (!actor) return fail("not_member", "You are not a member of this circle.");
  if (!roleHasPermission(actor.role, "circle.change_role")) {
    return fail("forbidden", "Only the owner can change roles.");
  }

  if (!assignableRoles(actor.role).includes(newRole)) {
    return fail("invalid_role", "That role cannot be assigned.");
  }

  const target = findMember(circle, targetMemberId);
  if (!target) return fail("not_found", "Member not found.");
  if (target.role === "owner") return fail("forbidden", "Cannot change the owner's role.");

  target.role = newRole;
  return ok(persist(circle));
}

/** Transfer ownership to another member (owner only). */
export function transferCircleOwnership(
  circleCode: string,
  ownerMemberId: string,
  newOwnerMemberId: string,
): CircleOperationResult<CapitalCircle> {
  const circle = getCircleByCode(circleCode);
  if (!circle) return fail("not_found", "Circle not found.");

  if (circle.ownerId !== ownerMemberId) {
    return fail("forbidden", "Only the owner can transfer ownership.");
  }

  const newOwner = findMember(circle, newOwnerMemberId);
  if (!newOwner) return fail("not_found", "Member not found.");

  const prevOwner = findMember(circle, ownerMemberId);
  if (prevOwner) prevOwner.role = "moderator";
  newOwner.role = "owner";
  circle.ownerId = newOwner.id;

  return ok(persist(circle));
}

/** Share a published scenario version to the circle feed. */
export function shareScenarioToCircle(
  input: ShareScenarioToCircleInput,
): CircleOperationResult<CircleSharedItem> {
  const circle = getCircleByCode(input.circleCode);
  if (!circle) return fail("not_found", "Circle not found.");

  const perm = requirePermission(circle, input.memberId, "circle.share_scenario");
  if (!perm.ok) return perm;

  const version = getPublishedVersion(input.versionId);
  if (!version) {
    return fail("scenario_not_found", "Scenario version not found on this device.");
  }

  const item: CircleSharedItem = {
    id: newShareId(),
    kind: "scenario_version",
    versionId: input.versionId,
    creationId: input.creationId,
    title: sanitizeCircleText(input.title || version.snapshot.title, 120) || version.snapshot.title,
    sharedByMemberId: perm.data.id,
    sharedByName: perm.data.name,
    sharedAt: new Date().toISOString(),
    note: input.note ? sanitizeCircleText(input.note, 120) : undefined,
  };

  circle.sharedItems = [item, ...circle.sharedItems].slice(0, MAX_SHARED);
  persist(circle);
  return ok(item);
}

/** Share a play run record to the circle feed. */
export function sharePlayRunToCircle(
  input: SharePlayRunToCircleInput,
): CircleOperationResult<CircleSharedItem> {
  const circle = getCircleByCode(input.circleCode);
  if (!circle) return fail("not_found", "Circle not found.");

  const perm = requirePermission(circle, input.memberId, "circle.share_scenario");
  if (!perm.ok) return perm;

  const play = getPlayRecord(input.playId);
  if (!play) {
    return fail("play_not_found", "Play run not found on this device.");
  }

  const item: CircleSharedItem = {
    id: newShareId(),
    kind: "play_run",
    versionId: input.versionId,
    creationId: input.creationId,
    playId: input.playId,
    runId: input.runId ?? play.runId,
    title: sanitizeCircleText(input.title || play.scenarioTitle, 120) || play.scenarioTitle,
    sharedByMemberId: perm.data.id,
    sharedByName: perm.data.name,
    sharedAt: new Date().toISOString(),
    note: input.note ? sanitizeCircleText(input.note, 120) : undefined,
  };

  circle.sharedItems = [item, ...circle.sharedItems].slice(0, MAX_SHARED);
  persist(circle);
  return ok(item);
}

/** Structured reaction on a shared item — enum only, no free text. */
export function addCircleReaction(
  input: AddCircleReactionInput,
): CircleOperationResult<CircleReaction> {
  const circle = getCircleByCode(input.circleCode);
  if (!circle) return fail("not_found", "Circle not found.");

  const perm = requirePermission(circle, input.memberId, "circle.react");
  if (!perm.ok) return perm;

  const share = circle.sharedItems.find((s) => s.id === input.shareId);
  if (!share) return fail("share_not_found", "Shared item not found.");

  const existing = circle.reactions.find(
    (r) => r.shareId === input.shareId && r.memberId === input.memberId,
  );
  if (existing) {
    existing.reaction = input.reaction;
    existing.at = new Date().toISOString();
    persist(circle);
    return ok(existing);
  }

  const reaction: CircleReaction = {
    id: newReactionId(),
    shareId: input.shareId,
    memberId: perm.data.id,
    memberName: perm.data.name,
    reaction: input.reaction,
    at: new Date().toISOString(),
  };

  circle.reactions = [reaction, ...circle.reactions].slice(0, MAX_REACTIONS);
  persist(circle);
  return ok(reaction);
}

export function getReactionsForShare(circle: CapitalCircle, shareId: string): CircleReaction[] {
  return circle.reactions.filter((r) => r.shareId === shareId);
}

export function importCircleJson(text: string): CircleOperationResult<CapitalCircle> {
  try {
    const circle = parseCapitalCircleImport(JSON.parse(text));
    persist(circle);
    setActiveCircleCode(circle.code);
    return ok(circle);
  } catch (e) {
    return fail("invalid_import", e instanceof Error ? e.message : "Invalid circle JSON.");
  }
}

export {
  getActiveCircle,
  getCircleByCode,
  listLocalCircles,
  exportCircleJson,
  setActiveCircleCode,
  roleHasPermission,
  canManageMember,
  assignableRoles,
};
