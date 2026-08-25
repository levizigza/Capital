import type {
  CircleBody,
  CreatorBody,
  DecisionBody,
  EventBody,
  ParentRef,
  RemixSource,
  RunBody,
  ScenarioBody,
  SocialObject,
  SocialObjectKind,
  SocialVisibility,
  WorldBody,
} from "./types";
import { createSocialObjectId } from "./ids";
import { parentRef } from "./hierarchy";
import { defaultOwnerPermissions } from "./permissions";
import { computeContentHashSync, createProvenance } from "./provenance";

type CreateEnvelopeOpts = {
  ownerId: string;
  visibility?: SocialVisibility;
  parents?: ParentRef[];
  remixSource?: RemixSource;
  legacyRef?: SocialObject["legacyRef"];
  shareTitle?: string;
  shareDescription?: string;
  shareable?: boolean;
  provenanceSource?: SocialObject["provenance"]["source"];
  contentHash?: string;
};

function baseEnvelope<K extends SocialObjectKind>(
  kind: K,
  body: unknown,
  opts: CreateEnvelopeOpts & { id?: string },
): Omit<SocialObject, "body" | "kind"> & { kind: K } {
  const now = new Date().toISOString();
  const visibility = opts.visibility ?? "private";
  const contentHash = opts.contentHash ?? computeContentHashSync(body);
  const id = opts.id ?? createSocialObjectId(kind);

  return {
    id,
    kind,
    ownerId: opts.ownerId,
    visibility,
    createdAt: now,
    updatedAt: now,
    version: 1,
    provenance: createProvenance(opts.provenanceSource ?? "authored", {
      contentHash,
      originalCreatorId: opts.ownerId,
    }),
    parents: opts.parents ?? [],
    permissions: defaultOwnerPermissions(kind, visibility),
    share: {
      shareable: opts.shareable ?? visibility !== "private",
      title: opts.shareTitle,
      description: opts.shareDescription,
      shareCount: 0,
    },
    moderation: { status: "draft" },
    remixSource: opts.remixSource,
    legacyRef: opts.legacyRef,
  };
}

export function createCreatorObject(
  body: CreatorBody,
  opts: Omit<CreateEnvelopeOpts, "ownerId"> & { id?: string } = {},
): Extract<SocialObject, { kind: "creator" }> {
  const id = opts.id ?? createSocialObjectId("creator");
  return {
    ...baseEnvelope("creator", body, { ...opts, id, ownerId: id }),
    body,
  };
}

export function createCircleObject(
  body: CircleBody,
  opts: CreateEnvelopeOpts & { creatorId: string },
): Extract<SocialObject, { kind: "circle" }> {
  return {
    ...baseEnvelope("circle", body, {
      ...opts,
      parents: [parentRef(opts.creatorId, "creator", "member_of")],
    }),
    body,
  };
}

export function createWorldObject(
  body: WorldBody,
  opts: CreateEnvelopeOpts & { creatorId: string },
): Extract<SocialObject, { kind: "world" }> {
  return {
    ...baseEnvelope("world", body, {
      ...opts,
      parents: [parentRef(opts.creatorId, "creator", "authored_by")],
    }),
    body,
  };
}

export function createScenarioObject(
  body: ScenarioBody,
  opts: CreateEnvelopeOpts & { worldId: string },
): Extract<SocialObject, { kind: "scenario" }> {
  return {
    ...baseEnvelope("scenario", body, {
      ...opts,
      parents: [parentRef(opts.worldId, "world", "contained_in")],
    }),
    body,
  };
}

export function createRunObject(
  body: RunBody,
  opts: CreateEnvelopeOpts & { scenarioId: string },
): Extract<SocialObject, { kind: "run" }> {
  return {
    ...baseEnvelope("run", body, {
      ...opts,
      parents: [parentRef(opts.scenarioId, "scenario", "spawned_from")],
    }),
    body,
  };
}

export function createDecisionObject(
  body: DecisionBody,
  opts: CreateEnvelopeOpts & { runId: string },
): Extract<SocialObject, { kind: "decision" }> {
  return {
    ...baseEnvelope("decision", body, {
      ...opts,
      parents: [parentRef(opts.runId, "run", "made_during")],
    }),
    body,
  };
}

export function createEventObject(
  body: EventBody,
  opts: CreateEnvelopeOpts & { parentId: string; parentKind: "decision" | "run" | "scenario" },
): Extract<SocialObject, { kind: "event" }> {
  return {
    ...baseEnvelope("event", body, {
      ...opts,
      parents: [parentRef(opts.parentId, opts.parentKind, "triggered_by")],
    }),
    body,
  };
}

/** Bump version and updatedAt after a content edit. */
export function bumpSocialObjectVersion(obj: SocialObject): SocialObject {
  const contentHash = computeContentHashSync(
    obj.kind === "creator" ? obj.body : { kind: obj.kind, body: obj.body },
  );
  return {
    ...obj,
    version: obj.version + 1,
    updatedAt: new Date().toISOString(),
    provenance: {
      ...obj.provenance,
      contentHash,
    },
  } as SocialObject;
}

export function createRemixSource(
  parent: SocialObject,
  forkedAt = new Date().toISOString(),
): RemixSource {
  const chain = [...(parent.remixSource?.remixChain ?? []), parent.id];
  return {
    parentObjectId: parent.id,
    parentKind: parent.kind,
    remixChain: chain.slice(-32),
    forkedAt,
  };
}
