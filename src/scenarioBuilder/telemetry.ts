import { analytics } from "@/islands/analytics";
import type { ScenarioDraft } from "./types";

export async function trackScenarioBuilderStarted(templateId: string): Promise<void> {
  await analytics.track("scenario_builder_started", { templateId });
}

export async function trackScenarioBuilderStep(
  draft: ScenarioDraft,
  step: ScenarioDraft["step"],
): Promise<void> {
  await analytics.track("scenario_builder_step", {
    draftId: draft.draftId,
    templateId: draft.templateId,
    step,
  });
}

export async function trackScenarioBuilderPlaytest(draft: ScenarioDraft): Promise<void> {
  await analytics.track("scenario_builder_playtest", {
    draftId: draft.draftId,
    templateId: draft.templateId,
    primitiveCount: draft.primitives.length,
  });
}

export async function trackScenarioBuilderCompleted(draft: ScenarioDraft): Promise<void> {
  await analytics.track("scenario_builder_completed", {
    draftId: draft.draftId,
    templateId: draft.templateId,
    guided: draft.templateId !== "blank_canvas",
  });
}
