export type {
  CapitalCircle,
  CircleKind,
  CircleMember,
  CircleReaction,
  CircleReactionKind,
  CircleRole,
  CircleSharedItem,
  CircleSharedItemKind,
  CreateCircleInput,
  JoinCircleInput,
  ShareScenarioToCircleInput,
  SharePlayRunToCircleInput,
  AddCircleReactionInput,
  CircleOperationResult,
} from "./types";

export {
  CIRCLE_KINDS,
  CIRCLE_ROLES,
  CIRCLE_REACTION_KINDS,
  CIRCLES_INDEX_STORE_KEY,
  CIRCLES_ACTIVE_STORE_KEY,
} from "./types";

export {
  roleHasPermission,
  canManageMember,
  assignableRoles,
  CIRCLE_ROLE_LABELS,
  CIRCLE_KIND_LABELS,
} from "./permissions";
export type { CirclePermission } from "./permissions";

export {
  createCircle,
  joinCircle,
  leaveCircle,
  setMemberRole,
  transferCircleOwnership,
  shareScenarioToCircle,
  sharePlayRunToCircle,
  addCircleReaction,
  getReactionsForShare,
  importCircleJson,
  getActiveCircle,
  getCircleByCode,
  listLocalCircles,
  exportCircleJson,
  setActiveCircleCode,
} from "./service";

export { capitalCirclesEnabled } from "./flags";

export const CIRCLE_REACTION_LABELS: Record<
  import("./types").CircleReactionKind,
  string
> = {
  insightful: "Insightful",
  helpful: "Helpful",
  curious: "Curious",
  caution: "Urged caution",
  celebrate: "Worth celebrating",
  learned_something: "Learned something",
};
