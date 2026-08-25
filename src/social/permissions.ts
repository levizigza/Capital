import type { SocialObjectKind, SocialPermissions, SocialVisibility } from "./types";

const ALL_TRUE: SocialPermissions = {
  canView: true,
  canEdit: true,
  canShare: true,
  canRemix: true,
  canDiscuss: true,
  canReact: true,
  canFollow: true,
  canSave: true,
};

const VIEW_ONLY: SocialPermissions = {
  canView: true,
  canEdit: false,
  canShare: false,
  canRemix: false,
  canDiscuss: false,
  canReact: false,
  canFollow: false,
  canSave: true,
};

const REMIXABLE_PUBLIC: SocialPermissions = {
  canView: true,
  canEdit: false,
  canShare: true,
  canRemix: true,
  canDiscuss: false,
  canReact: false,
  canFollow: true,
  canSave: true,
};

/** Default owner permissions for a newly created object. */
export function defaultOwnerPermissions(
  kind: SocialObjectKind,
  visibility: SocialVisibility,
): SocialPermissions {
  if (visibility === "private") {
    return { ...ALL_TRUE };
  }

  if (kind === "decision" || kind === "run") {
    return visibility === "public"
      ? { ...REMIXABLE_PUBLIC, canRemix: false, canShare: true }
      : { ...ALL_TRUE, canDiscuss: visibility === "circle" };
  }

  if (kind === "scenario" || kind === "world") {
    return visibility === "public" ? { ...REMIXABLE_PUBLIC } : { ...ALL_TRUE };
  }

  if (kind === "circle") {
    return { ...ALL_TRUE, canRemix: false };
  }

  return { ...ALL_TRUE };
}

/** Permissions granted to non-owners — used when sync/discuss ships. */
export function defaultAudiencePermissions(
  visibility: SocialVisibility,
  kind: SocialObjectKind,
): SocialPermissions {
  switch (visibility) {
    case "public":
      if (kind === "creator") {
        return { ...VIEW_ONLY, canFollow: true, canShare: false };
      }
      if (kind === "decision" || kind === "run") {
        return { ...VIEW_ONLY, canShare: true, canSave: true };
      }
      return { ...REMIXABLE_PUBLIC };
    case "circle":
      return {
        ...VIEW_ONLY,
        canDiscuss: true,
        canReact: true,
        canShare: kind !== "decision",
        canRemix: kind === "scenario" || kind === "world",
      };
    case "unlisted":
      return { ...VIEW_ONLY, canShare: true, canRemix: kind === "scenario" };
    case "private":
    default:
      return {
        canView: false,
        canEdit: false,
        canShare: false,
        canRemix: false,
        canDiscuss: false,
        canReact: false,
        canFollow: false,
        canSave: false,
      };
  }
}
