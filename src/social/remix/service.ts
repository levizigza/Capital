import type { VibeLevel } from "@/islands/studio/levelSchema";
import { VibeLevelSchema } from "@/islands/studio/levelSchema";

import type { RemixParameters, RemixScenarioRecord, RemixOperationResult } from "./types";
import { DEFAULT_REMIX_PARAMETERS, diffParameters } from "./parameters";
import { validateRemixParameters } from "./validation";
import {
  getRemixRecordByScenarioId,
  getRemixRecordByLevelId,
  isApprovedOriginalScenario,
  markScenarioApproved,
  upsertRemixRecord,
} from "./store";
import { formatRemixAttribution } from "./attribution";
import { remixModeEnabled } from "./flags";

export type RemixSourceContext = {
  scenarioId: string;
  title: string;
  creatorId: string;
  creatorName: string;
  level: VibeLevel;
  parameters?: RemixParameters;
  approved?: boolean;
};

function newScenarioId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function cloneLevelForRemix(level: VibeLevel, author: string, titleSuffix: string): VibeLevel {
  const id = newScenarioId("remix");
  return VibeLevelSchema.parse({
    ...level,
    id,
    author,
    title: `${level.title}${titleSuffix}`,
    description: level.description,
    createdAt: new Date().toISOString(),
    plays: 0,
    likes: 0,
    tags: [...new Set([...level.tags, "remix"])],
  });
}

function resolveOriginal(record: RemixScenarioRecord | null, ctx: RemixSourceContext) {
  if (record) {
    return {
      originalScenarioId: record.lineage.originalScenarioId,
      originalCreatorId: record.lineage.originalCreatorId,
      originalCreatorName: record.lineage.originalCreatorName,
      originalScenarioTitle: record.lineage.originalScenarioTitle,
      remixDepth: record.lineage.remixDepth,
    };
  }
  return {
    originalScenarioId: ctx.scenarioId,
    originalCreatorId: ctx.creatorId,
    originalCreatorName: ctx.creatorName,
    originalScenarioTitle: ctx.title,
    remixDepth: 0,
  };
}

function canRemixSource(ctx: RemixSourceContext): boolean {
  if (ctx.approved) return true;
  if (isApprovedOriginalScenario(ctx.scenarioId)) return true;
  const record = getRemixRecordByScenarioId(ctx.scenarioId);
  return Boolean(record?.approved);
}

/** Owner modifies their scenario with constrained parameter changes. */
export function modifyScenario(opts: {
  ownerId: string;
  ownerName: string;
  source: RemixSourceContext;
  parameterPatch: Partial<RemixParameters>;
}): RemixOperationResult {
  if (!remixModeEnabled()) {
    return { ok: false, code: "disabled", message: "Remix Mode is not enabled." };
  }
  if (opts.source.level.author !== opts.ownerName && opts.source.creatorId !== opts.ownerId) {
    return { ok: false, code: "not_owner", message: "Only the creator can modify this scenario." };
  }

  const existing = getRemixRecordByScenarioId(opts.source.scenarioId);
  const baseParams = existing?.parameters ?? opts.source.parameters ?? DEFAULT_REMIX_PARAMETERS;
  const validated = validateRemixParameters({ ...baseParams, ...opts.parameterPatch }, baseParams);
  if (!validated.ok) {
    return { ok: false, code: "invalid", message: "Invalid remix parameters.", issues: validated.issues };
  }

  const changedParameters = diffParameters(baseParams, validated.parameters);
  const lineage = {
    ...resolveOriginal(existing, opts.source),
    remixDepth: existing?.lineage.remixDepth ?? 0,
    version: (existing?.lineage.version ?? 1) + 1,
    changedParameters,
    creatorTier: "modify" as const,
  };

  const level = applyParametersToLevel(opts.source.level, validated.parameters, lineage);
  const record: RemixScenarioRecord = {
    scenarioId: opts.source.scenarioId,
    ownerId: opts.ownerId,
    ownerName: opts.ownerName,
    title: opts.source.title,
    lineage,
    parameters: validated.parameters,
    levelId: level.id,
    approved: existing?.approved ?? Boolean(opts.source.approved),
    createdAt: existing?.createdAt ?? new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  upsertRemixRecord(record);
  markScenarioApproved(opts.source.scenarioId);
  return { ok: true, record, level };
}

/** Duplicate an approved scenario and apply constrained parameter changes. */
export function remixScenario(opts: {
  ownerId: string;
  ownerName: string;
  source: RemixSourceContext;
  parameterPatch?: Partial<RemixParameters>;
}): RemixOperationResult {
  if (!remixModeEnabled()) {
    return { ok: false, code: "disabled", message: "Remix Mode is not enabled." };
  }
  if (!canRemixSource(opts.source)) {
    return {
      ok: false,
      code: "not_approved",
      message: "Only approved scenarios can be remixed.",
    };
  }

  const parentRecord = getRemixRecordByScenarioId(opts.source.scenarioId);
  const baseParams = parentRecord?.parameters ?? opts.source.parameters ?? DEFAULT_REMIX_PARAMETERS;
  const validated = validateRemixParameters(
    { ...baseParams, ...opts.parameterPatch },
    baseParams,
  );
  if (!validated.ok) {
    return { ok: false, code: "invalid", message: "Invalid remix parameters.", issues: validated.issues };
  }

  const original = resolveOriginal(parentRecord, opts.source);
  const changedParameters = diffParameters(baseParams, validated.parameters);
  const scenarioId = newScenarioId("sc");
  const cloned = cloneLevelForRemix(opts.source.level, opts.ownerName, " (Remix)");
  cloned.description = `${formatRemixAttribution({
    originalScenarioTitle: original.originalScenarioTitle,
    originalCreatorName: original.originalCreatorName,
  })} ${cloned.description}`.slice(0, 500);

  const lineage = {
    ...original,
    remixDepth: original.remixDepth + 1,
    version: 1,
    changedParameters,
    creatorTier: "remix" as const,
  };

  const level = applyParametersToLevel(cloned, validated.parameters, lineage);

  const record: RemixScenarioRecord = {
    scenarioId,
    ownerId: opts.ownerId,
    ownerName: opts.ownerName,
    title: level.title,
    lineage,
    parameters: validated.parameters,
    levelId: level.id,
    approved: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  upsertRemixRecord(record);
  return { ok: true, record, level };
}

/** Apply validated remix parameters to a VibeLevel (expenses + tags + difficulty). */
export function applyParametersToLevel(
  level: VibeLevel,
  params: RemixParameters,
  lineage: RemixScenarioRecord["lineage"],
): VibeLevel {
  const next: VibeLevel = {
    ...level,
    tags: [
      ...new Set([
        ...level.tags,
        `goal:${params.characterGoal}`,
        `economy:${params.economicEnvironment}`,
        `difficulty:${params.scenarioDifficulty}`,
        lineage.creatorTier,
      ]),
    ],
  };

  if (next.template === "budget-split" || next.expenses) {
    next.expenses = params.selectedExpenses;
  }

  return VibeLevelSchema.parse(next);
}

export function buildRemixSourceFromLevel(
  level: VibeLevel,
  ownerId: string,
  approved = false,
): RemixSourceContext {
  const record = getRemixRecordByLevelId(level.id);
  return {
    scenarioId: record?.scenarioId ?? level.id,
    title: level.title,
    creatorId: record?.ownerId ?? level.author,
    creatorName: record?.ownerName ?? level.author,
    level,
    parameters: record?.parameters,
    approved: approved || Boolean(record?.approved) || isApprovedOriginalScenario(level.id),
  };
}
