import type { ScenarioParameters } from "./parameters";
import { getScenarioTemplate, isGuidedTemplateId } from "./templates";
import {
  getScenarioDraft,
  hasCompletedGuidedBuild,
  markGuidedBuildComplete,
  upsertScenarioDraft,
} from "./store";
import { scenarioBuilderEnabled } from "./flags";
import { compileDraftToLevel, draftSummaryLines } from "./compile";
import { monthlyEconomics, validateDraftPatch, validateScenarioDraft } from "./validation";
import type {
  PlaytestResult,
  ScenarioBuilderOperationResult,
  ScenarioDraft,
  ScenarioTemplateId,
  WizardStep,
} from "./types";
import { invalidatePublicationOnEdit, recordCreatorPlaytestRun } from "./workflow/service";
import { createInitialPublicationState } from "./workflow/types";
import {
  trackScenarioBuilderCompleted,
  trackScenarioBuilderPlaytest,
  trackScenarioBuilderStarted,
  trackScenarioBuilderStep,
} from "./telemetry";

function newDraftId(): string {
  return `draft_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function assertEnabled(): ScenarioBuilderOperationResult | null {
  if (!scenarioBuilderEnabled()) {
    return { ok: false, code: "disabled", message: "Scenario Builder is not enabled." };
  }
  return null;
}

/** Start a new guided or blank draft from a template. */
export function createScenarioDraft(opts: {
  ownerId: string;
  ownerName: string;
  templateId: ScenarioTemplateId;
}): ScenarioBuilderOperationResult {
  const disabled = assertEnabled();
  if (disabled) return disabled;

  if (opts.templateId === "blank_canvas" && !hasCompletedGuidedBuild()) {
    return {
      ok: false,
      code: "locked",
      message: "Complete one guided scenario before using blank canvas.",
    };
  }

  const template = getScenarioTemplate(opts.templateId);
  if (!template) {
    return { ok: false, code: "invalid", message: "Unknown template." };
  }

  const now = new Date().toISOString();
  const draft: ScenarioDraft = {
    draftId: newDraftId(),
    ownerId: opts.ownerId,
    ownerName: opts.ownerName,
    templateId: opts.templateId,
    step: "template",
    title: template.title,
    description: template.storyHook,
    icon: template.icon,
    characterName: template.primitives.find((p) => p.kind === "character")?.data.name?.toString() ?? "You",
    primitives: template.primitives.map((p) => ({ ...p, data: { ...p.data } })),
    parameters: {
      ...template.defaultParameters,
      selectedExpenses: template.defaultParameters.selectedExpenses.map((e) => ({ ...e })),
    },
    publication: createInitialPublicationState(),
    createdAt: now,
    updatedAt: now,
  };

  const saved = upsertScenarioDraft(draft);
  void trackScenarioBuilderStarted(opts.templateId);
  void trackScenarioBuilderStep(saved, "template");
  return { ok: true, draft: saved };
}

export function advanceWizardStep(
  draftId: string,
  step: WizardStep,
): ScenarioBuilderOperationResult {
  const disabled = assertEnabled();
  if (disabled) return disabled;

  const existing = getScenarioDraft(draftId);
  if (!existing) {
    return { ok: false, code: "invalid", message: "Draft not found." };
  }

  const draft = upsertScenarioDraft({ ...existing, step });
  void trackScenarioBuilderStep(draft, step);
  return { ok: true, draft };
}

export function updateScenarioDraft(
  draftId: string,
  patch: Partial<
    Pick<ScenarioDraft, "title" | "description" | "characterName" | "parameters" | "primitives" | "icon">
  >,
): ScenarioBuilderOperationResult {
  const disabled = assertEnabled();
  if (disabled) return disabled;

  const existing = getScenarioDraft(draftId);
  if (!existing) {
    return { ok: false, code: "invalid", message: "Draft not found." };
  }

  if (existing.provenance?.locked) {
    return {
      ok: false,
      code: "invalid",
      message: "This scenario version is published and locked — start a new draft to edit.",
    };
  }

  const validated = validateDraftPatch(existing, patch);
  if (!validated.ok) {
    return {
      ok: false,
      code: "invalid",
      message: "Invalid scenario settings.",
      issues: validated.issues,
    };
  }

  const draft = upsertScenarioDraft(validated.draft);
  invalidatePublicationOnEdit(draftId);
  return { ok: true, draft: getScenarioDraft(draftId) ?? draft };
}

export function updateScenarioParameters(
  draftId: string,
  parameterPatch: Partial<ScenarioParameters>,
): ScenarioBuilderOperationResult {
  const existing = getScenarioDraft(draftId);
  if (!existing) {
    return { ok: false, code: "invalid", message: "Draft not found." };
  }
  return updateScenarioDraft(draftId, {
    parameters: { ...existing.parameters, ...parameterPatch },
  });
}

/** Validate and run a local playtest — no publishing. */
export function runScenarioPlaytest(draftId: string): PlaytestResult {
  const existing = getScenarioDraft(draftId);
  if (!existing) {
    return { ok: false, issues: [{ field: "general", message: "Draft not found." }] };
  }

  const result = validateScenarioDraft(existing);
  if (!result.ok) {
    return { ok: false, issues: result.issues };
  }

  const { monthlyNet, monthlyOut } = monthlyEconomics(result.draft.parameters);
  recordCreatorPlaytestRun(draftId);
  const afterPlaytest = getScenarioDraft(draftId);
  const saved = upsertScenarioDraft({
    ...result.draft,
    step: "playtest",
    publication: afterPlaytest?.publication ?? result.draft.publication,
  });

  if (isGuidedTemplateId(result.draft.templateId)) {
    markGuidedBuildComplete();
  }
  void trackScenarioBuilderPlaytest(saved);
  void trackScenarioBuilderCompleted(saved);

  return {
    ok: true,
    level: result.level,
    draft: saved,
    monthlyNet,
    monthlyOut,
  };
}

export function finalizeScenarioDraft(draftId: string): PlaytestResult {
  return runScenarioPlaytest(draftId);
}

export function canUseBlankCanvas(): boolean {
  return hasCompletedGuidedBuild();
}

export { draftSummaryLines, compileDraftToLevel, monthlyEconomics, validateScenarioDraft };
