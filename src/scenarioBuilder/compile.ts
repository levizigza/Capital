import { createStarterLevel, VibeLevelSchema } from "@/islands/studio/levelSchema";
import type { ScenarioDraft } from "./types";

function newLevelId(): string {
  return `builder_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

/** Compile a validated draft into a playable VibeLevel — no publishing side effects. */
export function compileDraftToLevel(draft: ScenarioDraft) {
  const level = createStarterLevel("budget-split", draft.ownerName);
  const tags = [
    "scenario-builder",
    `template:${draft.templateId}`,
    `goal:${draft.parameters.characterGoal}`,
    `economy:${draft.parameters.economicEnvironment}`,
    `difficulty:${draft.parameters.scenarioDifficulty}`,
    `primitives:${draft.primitives.length}`,
  ];

  return VibeLevelSchema.parse({
    ...level,
    id: newLevelId(),
    title: draft.title.trim() || "Untitled Scenario",
    description: draft.description.trim() || draft.title,
    icon: draft.icon,
    author: draft.ownerName,
    expenses: draft.parameters.selectedExpenses,
    tags: [...new Set([...level.tags, ...tags])],
    createdAt: new Date().toISOString(),
    plays: 0,
    likes: 0,
  });
}

export function draftSummaryLines(draft: ScenarioDraft): string[] {
  const { salary, housingCost, debt, startingCash, dependents, economicEnvironment } = draft.parameters;
  return [
    `Character: ${draft.characterName || "You"}`,
    `Income: $${salary}/mo · Housing: $${housingCost}/mo`,
    `Cash: $${startingCash} · Debt: $${debt}`,
    `Dependents: ${dependents} · Economy: ${economicEnvironment}`,
    `Primitives: ${draft.primitives.length}`,
  ];
}
