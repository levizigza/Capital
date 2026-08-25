import type { CircleRole } from "./types";

export type CirclePermission =
  | "circle.invite"
  | "circle.remove_member"
  | "circle.change_role"
  | "circle.delete"
  | "circle.share_scenario"
  | "circle.react"
  | "circle.leave";

const ROLE_PERMISSIONS: Record<CircleRole, ReadonlySet<CirclePermission>> = {
  owner: new Set([
    "circle.invite",
    "circle.remove_member",
    "circle.change_role",
    "circle.delete",
    "circle.share_scenario",
    "circle.react",
    "circle.leave",
  ]),
  moderator: new Set([
    "circle.invite",
    "circle.remove_member",
    "circle.share_scenario",
    "circle.react",
    "circle.leave",
  ]),
  member: new Set(["circle.share_scenario", "circle.react", "circle.leave"]),
  viewer: new Set(["circle.leave"]),
};

export function roleHasPermission(role: CircleRole, permission: CirclePermission): boolean {
  return ROLE_PERMISSIONS[role]?.has(permission) ?? false;
}

export function canManageMember(actorRole: CircleRole, targetRole: CircleRole): boolean {
  if (targetRole === "owner") return false;
  if (actorRole === "owner") return true;
  if (actorRole === "moderator") return targetRole === "member" || targetRole === "viewer";
  return false;
}

export function assignableRoles(actorRole: CircleRole): CircleRole[] {
  if (actorRole === "owner") return ["moderator", "member", "viewer"];
  return [];
}

export const CIRCLE_ROLE_LABELS: Record<CircleRole, string> = {
  owner: "Owner",
  moderator: "Moderator",
  member: "Member",
  viewer: "Viewer",
};

export const CIRCLE_KIND_LABELS: Record<
  import("./types").CircleKind,
  { label: string; icon: string }
> = {
  friends: { label: "Friends", icon: "👋" },
  classroom: { label: "Classroom", icon: "🏫" },
  family: { label: "Family", icon: "🏠" },
  entrepreneurship_club: { label: "Entrepreneurship club", icon: "🚀" },
  investing_club: { label: "Investing club", icon: "📈" },
  creator_community: { label: "Creator community", icon: "✨" },
};
