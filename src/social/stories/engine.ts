import { v4 as uuidv4 } from "uuid";

import { ensureLedger, netCashflow } from "@/islands/voyagerLedger";
import type { DecisionTimeline } from "@/islands/decisionTimeline";
import type { IslandSaveV1 } from "@/islands/types";

import { createSocialObjectId } from "../ids";
import { fillStorySlots } from "./slots";
import {
  STORY_TEMPLATES_BY_PRIORITY,
  type StoryMatchContext,
  type StoryTemplate,
  type StoryTemplateCopy,
} from "./templates";
import type { RunStoryCard, RunStoryCharacter, RunStoryEconomicValue } from "./types";
import { saveRunStory, hasGeneratedStoryKey, makeStoryDedupeKey } from "./store";
import { trackStoryGenerated } from "./telemetry";
import { emitRunStoryGenerated } from "./notify";
import { computeContentHashSync } from "../provenance";

function inferOrgan(ctx: StoryMatchContext): RunStoryCard["share"]["organId"] {
  const island = ctx.timeline?.context.islandId ?? ctx.after.currentIslandId ?? "";
  const c = island.toLowerCase();
  if (c.includes("paycheck")) return "clock";
  if (c.includes("credit")) return "spiral";
  if (c.includes("coin") || c.includes("cove")) return "coin";
  return "memory";
}

function fillCopy(
  copy: StoryTemplateCopy,
  slots: Record<string, string | number | undefined>,
  organId: RunStoryCard["share"]["organId"],
): Pick<
  RunStoryCard,
  | "event"
  | "context"
  | "playerDecision"
  | "immediateConsequence"
  | "longTermConsequence"
  | "presentation"
  | "share"
> {
  const fill = (s: string) => fillStorySlots(s, slots);
  return {
    event: copy.event,
    context: fill(copy.context),
    playerDecision: fill(copy.playerDecision),
    immediateConsequence: fill(copy.immediateConsequence),
    longTermConsequence: copy.longTermConsequence ? fill(copy.longTermConsequence) : undefined,
    presentation: {
      headline: fill(copy.presentation.headline),
      teaser: fill(copy.presentation.teaser),
      revealTitle: fill(copy.presentation.revealTitle),
      kidLine: fill(copy.presentation.kidLine),
    },
    share: {
      title: fill(copy.share.title),
      description: fill(copy.share.description),
      textBlurb: fill(copy.share.textBlurb),
      organId,
    },
  };
}

function buildCharacters(ctx: StoryMatchContext): RunStoryCharacter[] {
  const chars: RunStoryCharacter[] = [
    { id: "player", name: ctx.voyagerName, role: "player" },
  ];
  if (ctx.timeline?.context.islandName) {
    chars.push({
      id: ctx.timeline.context.islandId,
      name: ctx.timeline.context.islandName,
      role: "system",
    });
  }
  const plaque = ctx.after.harborScars?.slice(-1)[0];
  if (plaque) {
    chars.push({ id: plaque.id, name: plaque.label, role: "npc" });
  }
  return chars;
}

function buildEconomicValues(ctx: StoryMatchContext): RunStoryEconomicValue[] {
  const afterLedger = ensureLedger(ctx.after.voyagerLedger);
  const beforeLedger = ensureLedger(ctx.before.voyagerLedger);
  const values: RunStoryEconomicValue[] = [
    { key: "net_cashflow", label: "Net cashflow", value: netCashflow(afterLedger), unit: "$/mo" },
    { key: "salary", label: "Salary", value: afterLedger.salaryIncome, unit: "$/mo" },
  ];
  if (ctx.entry?.stateBefore && ctx.entry.stateAfter) {
    values.push(
      { key: "coins_before", label: "Coins before", value: ctx.entry.stateBefore.money, unit: "$" },
      { key: "coins_after", label: "Coins after", value: ctx.entry.stateAfter.money, unit: "$" },
    );
  }
  if (beforeLedger.salaryIncome !== afterLedger.salaryIncome) {
    values.push({
      key: "salary_delta",
      label: "Salary change",
      value: afterLedger.salaryIncome - beforeLedger.salaryIncome,
      unit: "$/mo",
    });
  }
  return values;
}

function resolveRunId(ctx: StoryMatchContext): string {
  if (ctx.timeline?.id) return ctx.timeline.id;
  const ledger = ensureLedger(ctx.after.voyagerLedger);
  const fp = computeContentHashSync({
    holdings: ledger.holdings.map((h) => h.id).sort(),
    salary: ledger.salaryIncome,
    escaped: ledger.harborEscaped,
    scars: (ctx.after.harborScars ?? []).map((s) => s.id),
  });
  return `ru_save_${fp}`;
}

function resolveDecisionId(ctx: StoryMatchContext): string {
  if (ctx.entry && ctx.timeline) {
    return `de_${ctx.timeline.id}_${ctx.entry.timestamp.replace(/\W/g, "").slice(0, 12)}`;
  }
  return createSocialObjectId("decision");
}

function buildCard(template: StoryTemplate, ctx: StoryMatchContext): RunStoryCard {
  const slots = template.slots(ctx);
  const organId = inferOrgan(ctx);
  const filled = fillCopy(template.copy, slots, organId);
  const runId = resolveRunId(ctx);
  const decisionId = resolveDecisionId(ctx);

  return {
    id: `rs_${uuidv4().replace(/-/g, "")}`,
    templateId: template.id,
    kind: template.kind,
    runId,
    decisionId,
    event: filled.event,
    context: filled.context,
    playerDecision: filled.playerDecision,
    immediateConsequence: filled.immediateConsequence,
    longTermConsequence: filled.longTermConsequence,
    affectedCharacters: buildCharacters(ctx),
    economicValues: buildEconomicValues(ctx),
    presentation: filled.presentation,
    share: filled.share,
    createdAt: new Date().toISOString(),
  };
}

function tryTemplate(template: StoryTemplate, ctx: StoryMatchContext): RunStoryCard | null {
  if (!template.match(ctx)) return null;
  const runId = resolveRunId(ctx);
  const key = makeStoryDedupeKey(template.id, runId, ctx.entry?.timestamp);
  if (hasGeneratedStoryKey(key)) return null;
  const card = buildCard(template, ctx);
  saveRunStory(card, key);
  void trackStoryGenerated(card);
  emitRunStoryGenerated(card);
  return card;
}

/** Evaluate data-driven templates against a save delta. Returns first new card. */
export function tryGenerateRunStoryFromSaveDelta(
  before: IslandSaveV1,
  after: IslandSaveV1,
  voyagerName: string,
  opts?: { timeline?: DecisionTimeline; entry?: StoryMatchContext["entry"] },
): RunStoryCard | null {
  const ctx: StoryMatchContext = {
    before,
    after,
    voyagerName,
    timeline: opts?.timeline,
    entry: opts?.entry ?? opts?.timeline?.entries[opts.timeline.entries.length - 1],
  };

  for (const template of STORY_TEMPLATES_BY_PRIORITY) {
    const card = tryTemplate(template, ctx);
    if (card) return card;
  }
  return null;
}

/** Generate from a minigame / quest decision timeline. */
export function tryGenerateRunStoryFromTimeline(
  timeline: DecisionTimeline,
  save: IslandSaveV1,
  voyagerName: string,
): RunStoryCard | null {
  if (timeline.entries.length === 0) return null;
  const entry =
    [...timeline.entries].sort(
      (a, b) => (b.impactScore ?? 0) - (a.impactScore ?? 0),
    )[0] ?? timeline.entries[timeline.entries.length - 1]!;
  return tryGenerateRunStoryFromSaveDelta(save, save, voyagerName, { timeline, entry });
}
