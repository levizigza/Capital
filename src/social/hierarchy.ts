import type { ParentRef, SocialObject, SocialObjectKind } from "./types";

/** Allowed parent kinds for each social object kind (direct containment). */
export const ALLOWED_PARENT_KINDS: Record<SocialObjectKind, SocialObjectKind[]> = {
  creator: [],
  circle: ["creator"],
  world: ["creator"],
  scenario: ["world"],
  run: ["scenario"],
  decision: ["run"],
  event: ["decision", "run", "scenario"],
};

/** Required parent kind — null when optional or root. */
export const REQUIRED_PARENT_KIND: Partial<Record<SocialObjectKind, SocialObjectKind>> = {
  circle: "creator",
  world: "creator",
  scenario: "world",
  run: "scenario",
  decision: "run",
};

export type HierarchyViolation = {
  code: "missing_required_parent" | "invalid_parent_kind" | "orphan_parent";
  message: string;
};

export function validateParentKinds(obj: SocialObject): HierarchyViolation[] {
  const violations: HierarchyViolation[] = [];
  const allowed = ALLOWED_PARENT_KINDS[obj.kind];
  const required = REQUIRED_PARENT_KIND[obj.kind];

  if (required) {
    const hasRequired = obj.parents.some((p) => p.kind === required);
    if (!hasRequired) {
      violations.push({
        code: "missing_required_parent",
        message: `${obj.kind} requires a parent of kind ${required}`,
      });
    }
  }

  for (const parent of obj.parents) {
    if (!allowed.includes(parent.kind)) {
      violations.push({
        code: "invalid_parent_kind",
        message: `${obj.kind} cannot have parent kind ${parent.kind}`,
      });
    }
  }

  return violations;
}

export function isValidHierarchy(obj: SocialObject): boolean {
  return validateParentKinds(obj).length === 0;
}

export function parentRef(
  id: string,
  kind: SocialObjectKind,
  role?: string,
): ParentRef {
  return role ? { id, kind, role } : { id, kind };
}

/** Walk ancestor chain for remix / provenance (ids only). */
export function collectAncestorIds(obj: SocialObject): string[] {
  const seen = new Set<string>();
  const out: string[] = [];

  function walk(parents: ParentRef[]) {
    for (const p of parents) {
      if (seen.has(p.id)) continue;
      seen.add(p.id);
      out.push(p.id);
    }
  }

  walk(obj.parents);
  if (obj.remixSource) {
    for (const id of obj.remixSource.remixChain) {
      if (!seen.has(id)) {
        seen.add(id);
        out.push(id);
      }
    }
  }
  return out;
}
