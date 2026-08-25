import type { DecisionEntry, DecisionTimeline } from "@/islands/decisionTimeline";
import { netCashflow, HARBOR_ESCAPE_TARGET } from "@/islands/voyagerLedger";
import type { IslandSaveV1 } from "@/islands/types";
import type { LedgerHolding } from "@/islands/voyagerLedger";
import { harborWeatherMood } from "@/islands/harborWeather";

import type { RunStoryKind } from "./types";
import type { StorySlotValues } from "./slots";

export type StoryMatchContext = {
  before: IslandSaveV1;
  after: IslandSaveV1;
  voyagerName: string;
  timeline?: DecisionTimeline;
  entry?: DecisionEntry;
};

export type StoryTemplateCopy = {
  event: string;
  context: string;
  playerDecision: string;
  immediateConsequence: string;
  longTermConsequence?: string;
  presentation: {
    headline: string;
    teaser: string;
    revealTitle: string;
    kidLine: string;
  };
  share: {
    title: string;
    description: string;
    textBlurb: string;
  };
};

export type StoryTemplate = {
  id: string;
  kind: RunStoryKind;
  priority: number;
  match: (ctx: StoryMatchContext) => boolean;
  slots: (ctx: StoryMatchContext) => StorySlotValues;
  copy: StoryTemplateCopy;
};

function newHoldings(before: IslandSaveV1, after: IslandSaveV1): LedgerHolding[] {
  const prev = new Set((before.voyagerLedger?.holdings ?? []).map((h) => h.id));
  return (after.voyagerLedger?.holdings ?? []).filter((h) => !prev.has(h.id));
}

function removedHoldings(before: IslandSaveV1, after: IslandSaveV1): LedgerHolding[] {
  const next = new Set((after.voyagerLedger?.holdings ?? []).map((h) => h.id));
  return (before.voyagerLedger?.holdings ?? []).filter((h) => !next.has(h.id));
}

function latestLedgerText(after: IslandSaveV1): string {
  return after.voyagerLedger?.recentEvents?.[0]?.text ?? "";
}

function entryDebtDelta(entry?: DecisionEntry): number {
  const b = entry?.stateBefore?.debt ?? 0;
  const a = entry?.stateAfter?.debt ?? 0;
  return a - b;
}

function entryMoneyDelta(entry?: DecisionEntry): number {
  const b = entry?.stateBefore?.money ?? 0;
  const a = entry?.stateAfter?.money ?? 0;
  return a - b;
}

function choseRentOverBuy(entry?: DecisionEntry): boolean {
  if (!entry) return false;
  const chosen = entry.action.chosenLabel.toLowerCase();
  const alts = entry.alternatives.map((a) => a.toLowerCase()).join(" ");
  return (
    (chosen.includes("rent") || chosen.includes("lease")) &&
    (alts.includes("buy") || alts.includes("own") || alts.includes("mortgage"))
  );
}

function choseWaitOrPass(entry?: DecisionEntry): boolean {
  if (!entry) return false;
  const chosen = entry.action.chosenLabel.toLowerCase();
  return chosen.includes("wait") || chosen.includes("pass") || chosen.includes("skip");
}

function holdingMatches(h: LedgerHolding, pattern: RegExp): boolean {
  return pattern.test(h.name) || pattern.test(h.id);
}

export const STORY_TEMPLATES: StoryTemplate[] = [
  {
    id: "story_paid_off_business_loan",
    kind: "paid_off_business_loan",
    priority: 90,
    match: (ctx) => {
      const removed = removedHoldings(ctx.before, ctx.after).some((h) => h.kind === "liability");
      const debtCleared = entryDebtDelta(ctx.entry) < 0 && (ctx.entry?.stateAfter?.debt ?? 1) === 0;
      return removed || debtCleared;
    },
    slots: (ctx) => {
      const removed = removedHoldings(ctx.before, ctx.after)[0];
      return {
        voyagerName: ctx.voyagerName,
        loanName: removed?.name ?? "business loan",
        cashflow: netCashflow(ctx.after.voyagerLedger ?? ctx.before.voyagerLedger!),
        islandName: ctx.timeline?.context.islandName ?? "Harbor",
      };
    },
    copy: {
      event: "Paid off a business loan",
      context: "{{voyagerName}} cleared {{loanName}} after grinding at {{islandName}}.",
      playerDecision: "Commit savings to retire the debt instead of spending.",
      immediateConsequence: "Monthly cashflow loosens — one less bill each Pay Day.",
      longTermConsequence: "Future income can fund assets instead of digging out of old debt.",
      presentation: {
        headline: "A loan finally closed",
        teaser: "Someone chose to pay a debt down before treating themselves.",
        revealTitle: "Paid off {{loanName}}",
        kidLine: "{{voyagerName}} freed a bill — the Harbor can breathe.",
      },
      share: {
        title: "Capital · Loan paid off",
        description: "{{voyagerName}} retired {{loanName}}.",
        textBlurb: "Capital Run Story · {{voyagerName}} paid off {{loanName}}.",
      },
    },
  },
  {
    id: "story_lost_job",
    kind: "lost_job",
    priority: 85,
    match: (ctx) => {
      const b = ctx.before.voyagerLedger?.salaryIncome ?? 0;
      const a = ctx.after.voyagerLedger?.salaryIncome ?? 0;
      return a < b - 4;
    },
    slots: (ctx) => ({
      voyagerName: ctx.voyagerName,
      oldIncome: ctx.before.voyagerLedger?.salaryIncome ?? 0,
      newIncome: ctx.after.voyagerLedger?.salaryIncome ?? 0,
    }),
    copy: {
      event: "Lost a job",
      context: "Income dropped from ${{oldIncome}}/mo to ${{newIncome}}/mo.",
      playerDecision: "Absorb the shock and rebuild cashflow from Harbor deals.",
      immediateConsequence: "Less room each Pay Day — needs come first.",
      longTermConsequence: "Assets and side income matter more until salary returns.",
      presentation: {
        headline: "Income took a hit",
        teaser: "A Voyager's paycheck changed — the grind got tighter.",
        revealTitle: "Lost steady income",
        kidLine: "{{voyagerName}} lost part of a paycheck and kept walking.",
      },
      share: {
        title: "Capital · Income shock",
        description: "{{voyagerName}} faced a job income drop.",
        textBlurb: "Capital Run Story · {{voyagerName}} lost part of a paycheck.",
      },
    },
  },
  {
    id: "story_bought_first_home",
    kind: "bought_first_home",
    priority: 80,
    match: (ctx) => {
      const added = newHoldings(ctx.before, ctx.after);
      const hadHome = (ctx.before.voyagerLedger?.holdings ?? []).some((h) =>
        holdingMatches(h, /home|house|roof|real/i),
      );
      return (
        !hadHome &&
        added.some((h) => h.kind === "asset" && holdingMatches(h, /home|house|roof|real/i))
      );
    },
    slots: (ctx) => {
      const home =
        newHoldings(ctx.before, ctx.after).find((h) => h.kind === "asset") ??
        ({ name: "first home", monthlyAmount: 0 } as LedgerHolding);
      return {
        voyagerName: ctx.voyagerName,
        assetName: home.name,
        monthly: home.monthlyAmount,
      };
    },
    copy: {
      event: "Bought a first home",
      context: "{{voyagerName}} closed on {{assetName}} — a place on the archipelago.",
      playerDecision: "Trade coins now for a steady roof and long-term stake.",
      immediateConsequence: "Up-front cost, but +${{monthly}}/mo in equity-style cashflow.",
      longTermConsequence: "Ownership builds buffer against rent shocks.",
      presentation: {
        headline: "A first big purchase",
        teaser: "Someone traded short-term coins for a long-term stake.",
        revealTitle: "Bought {{assetName}}",
        kidLine: "{{voyagerName}} bought a stake that keeps paying back.",
      },
      share: {
        title: "Capital · First home stake",
        description: "{{voyagerName}} bought {{assetName}}.",
        textBlurb: "Capital Run Story · {{voyagerName}} bought {{assetName}}.",
      },
    },
  },
  {
    id: "story_business_failed",
    kind: "business_failed",
    priority: 75,
    match: (ctx) => {
      const failTimeline = ctx.timeline && ctx.timeline.success === false;
      const newLiab = newHoldings(ctx.before, ctx.after).some((h) => h.kind === "liability");
      return Boolean(failTimeline || newLiab);
    },
    slots: (ctx) => ({
      voyagerName: ctx.voyagerName,
      ventureName: ctx.timeline?.context.minigameName ?? ctx.entry?.action.eventTitle ?? "the venture",
      islandName: ctx.timeline?.context.islandName ?? "an island",
    }),
    copy: {
      event: "Business failed",
      context: "{{ventureName}} on {{islandName}} did not hold.",
      playerDecision: "Push growth before the buffer was ready.",
      immediateConsequence: "Coins and cashflow took a hit — dignity retry remains.",
      longTermConsequence: "Next venture needs a thicker cushion first.",
      presentation: {
        headline: "A venture stumbled",
        teaser: "Not every business bet lands — someone learned that the hard way.",
        revealTitle: "{{ventureName}} failed",
        kidLine: "{{voyagerName}} lost a bet and stayed in the Harbor grind.",
      },
      share: {
        title: "Capital · Venture setback",
        description: "{{voyagerName}} — {{ventureName}} did not hold.",
        textBlurb: "Capital Run Story · {{voyagerName}} survived a failed venture.",
      },
    },
  },
  {
    id: "story_survived_expense",
    kind: "survived_unexpected_expense",
    priority: 70,
    match: (ctx) => {
      const delta = entryMoneyDelta(ctx.entry);
      const afterMoney = ctx.entry?.stateAfter?.money ?? 0;
      if (delta >= -5) return false;
      if (afterMoney < 0) return false;
      const text = latestLedgerText(ctx.after).toLowerCase();
      return delta <= -10 || text.includes("bill") || text.includes("expense");
    },
    slots: (ctx) => ({
      voyagerName: ctx.voyagerName,
      cost: Math.abs(entryMoneyDelta(ctx.entry)) || "several",
      buffer: ctx.entry?.stateAfter?.money ?? 0,
      shockName: ctx.entry?.action.eventTitle ?? "Unexpected expense",
    }),
    copy: {
      event: "Survived an unexpected expense",
      context: "{{shockName}} hit while {{voyagerName}} still had a buffer.",
      playerDecision: "Pay the shock without going into debt.",
      immediateConsequence: "Coins dropped, but the Voyager stayed above zero.",
      longTermConsequence: "The buffer proved its job — save before the next surprise.",
      presentation: {
        headline: "Weathered a money shock",
        teaser: "An surprise bill arrived — see if the buffer held.",
        revealTitle: "Survived {{shockName}}",
        kidLine: "{{voyagerName}} paid a shock and kept going.",
      },
      share: {
        title: "Capital · Shock survived",
        description: "{{voyagerName}} absorbed {{shockName}}.",
        textBlurb: "Capital Run Story · {{voyagerName}} survived an unexpected expense.",
      },
    },
  },
  {
    id: "story_rent_over_buy",
    kind: "chose_renting_over_buying",
    priority: 74,
    match: (ctx) => choseRentOverBuy(ctx.entry),
    slots: (ctx) => ({
      voyagerName: ctx.voyagerName,
      choice: ctx.entry?.action.chosenLabel ?? "Rent",
      alt: ctx.entry?.alternatives[0] ?? "Buy",
    }),
    copy: {
      event: "Chose renting over buying",
      context: "{{voyagerName}} picked flexibility over locking coins in a mortgage.",
      playerDecision: "{{choice}} instead of {{alt}}.",
      immediateConsequence: "Lower upfront cost — more coins free for the next shock.",
      longTermConsequence: "Rent stays a tradeoff: freedom now vs equity later.",
      presentation: {
        headline: "Rent or own?",
        teaser: "Someone picked monthly flexibility over a big purchase.",
        revealTitle: "Chose renting",
        kidLine: "{{voyagerName}} kept coins loose instead of buying now.",
      },
      share: {
        title: "Capital · Rent vs buy",
        description: "{{voyagerName}} chose renting over buying.",
        textBlurb: "Capital Run Story · {{voyagerName}} chose rent over buy.",
      },
    },
  },
  {
    id: "story_recovered_bankruptcy",
    kind: "recovered_from_bankruptcy",
    priority: 88,
    match: (ctx) => {
      const escaped = !ctx.before.voyagerLedger?.harborEscaped && ctx.after.voyagerLedger?.harborEscaped;
      const cfBefore = netCashflow(ctx.before.voyagerLedger ?? ctx.before.voyagerLedger!);
      const cfAfter = netCashflow(ctx.after.voyagerLedger ?? ctx.after.voyagerLedger!);
      const recovered = cfBefore < 10 && cfAfter >= HARBOR_ESCAPE_TARGET;
      return escaped || recovered;
    },
    slots: (ctx) => ({
      voyagerName: ctx.voyagerName,
      cashflow: netCashflow(ctx.after.voyagerLedger!),
      target: HARBOR_ESCAPE_TARGET,
    }),
    copy: {
      event: "Recovered from bankruptcy",
      context: "{{voyagerName}} climbed out of paycheck-to-paycheck grind.",
      playerDecision: "Stack assets and Pay Days until cashflow crossed ${{target}}/mo.",
      immediateConsequence: "Harbor weather eased — Freedom Seal within reach.",
      longTermConsequence: "Strong cashflow unlocks harder doors on the archipelago.",
      presentation: {
        headline: "Climbed out of the grind",
        teaser: "Someone escaped paycheck-to-paycheck — see how.",
        revealTitle: "Recovered from the grind",
        kidLine: "{{voyagerName}} turned the Harbor grind into escape velocity.",
      },
      share: {
        title: "Capital · Grind escaped",
        description: "{{voyagerName}} recovered to ${{cashflow}}/mo cashflow.",
        textBlurb: "Capital Run Story · {{voyagerName}} escaped paycheck-to-paycheck.",
      },
    },
  },
  {
    id: "story_rejected_risky_investment",
    kind: "rejected_risky_investment",
    priority: 68,
    match: (ctx) => {
      const storm = harborWeatherMood(ctx.after) === "storm" || harborWeatherMood(ctx.after) === "tight";
      const waitEntry = choseWaitOrPass(ctx.entry);
      const waitLedger = latestLedgerText(ctx.after).toLowerCase().includes("wait");
      const noNewAssets = newHoldings(ctx.before, ctx.after).length === 0;
      return (waitEntry || waitLedger) && storm && noNewAssets;
    },
    slots: (ctx) => ({
      voyagerName: ctx.voyagerName,
      choice: ctx.entry?.action.chosenLabel ?? "Wait",
      mood: harborWeatherMood(ctx.after),
    }),
    copy: {
      event: "Rejected a risky investment",
      context: "Storm weather — {{voyagerName}} kept the buffer instead of chasing a deal.",
      playerDecision: "{{choice}} when the market felt {{mood}}.",
      immediateConsequence: "Coins stayed ready for the next bill or better opening.",
      longTermConsequence: "Patience avoids stacking debt in bad weather.",
      presentation: {
        headline: "Passed on a risky deal",
        teaser: "Storm clouds — someone walked away from a shiny bet.",
        revealTitle: "Rejected a risky investment",
        kidLine: "{{voyagerName}} waited when the weather looked wrong.",
      },
      share: {
        title: "Capital · Risk passed",
        description: "{{voyagerName}} rejected a risky deal in {{mood}} weather.",
        textBlurb: "Capital Run Story · {{voyagerName}} passed on a risky investment.",
      },
    },
  },
  {
    id: "story_grew_company",
    kind: "grew_company",
    priority: 72,
    match: (ctx) => {
      return newHoldings(ctx.before, ctx.after).some(
        (h) => h.kind === "asset" && holdingMatches(h, /stand|booth|company|lemonade|shell|business/i),
      );
    },
    slots: (ctx) => {
      const asset = newHoldings(ctx.before, ctx.after).find((h) => h.kind === "asset")!;
      return {
        voyagerName: ctx.voyagerName,
        assetName: asset.name,
        monthly: asset.monthlyAmount,
      };
    },
    copy: {
      event: "Grew a company",
      context: "{{voyagerName}} bought {{assetName}} — income that works while you sail.",
      playerDecision: "Invest coins in an income asset on the board.",
      immediateConsequence: "+${{monthly}}/mo cashflow after the upfront cost.",
      longTermConsequence: "Assets stack — each one pushes Freedom Seal closer.",
      presentation: {
        headline: "Built a tiny business",
        teaser: "Someone traded coins today for income tomorrow.",
        revealTitle: "Grew {{assetName}}",
        kidLine: "{{voyagerName}} planted a business that pays back monthly.",
      },
      share: {
        title: "Capital · Company grew",
        description: "{{voyagerName}} grew {{assetName}} (+${{monthly}}/mo).",
        textBlurb: "Capital Run Story · {{voyagerName}} grew {{assetName}}.",
      },
    },
  },
  {
    id: "story_helped_character",
    kind: "helped_character_financially",
    priority: 60,
    match: (ctx) => {
      const newScar = (ctx.after.harborScars?.length ?? 0) > (ctx.before.harborScars?.length ?? 0);
      const plaque = ctx.after.harborScars?.slice(-1)[0];
      const homecoming = ctx.after.harborHomecoming?.pending && !ctx.before.harborHomecoming?.pending;
      return Boolean(newScar && plaque?.kind === "plaque") || Boolean(homecoming);
    },
    slots: (ctx) => {
      const plaque = ctx.after.harborScars?.slice(-1)[0];
      return {
        voyagerName: ctx.voyagerName,
        scarLabel: plaque?.label ?? "a Harbor Take",
        witness: "Piggy Penny",
      };
    },
    copy: {
      event: "Helped another character financially",
      context: "{{witness}} felt {{voyagerName}}'s choice ripple through Harbor.",
      playerDecision: "Finish a Take that names the plaque: {{scarLabel}}.",
      immediateConsequence: "Harbor memory keeps the story — locals will retell it.",
      longTermConsequence: "Relationships echo in day-2 rumors and plaza tone.",
      presentation: {
        headline: "Harbor remembered a choice",
        teaser: "Someone's money choice became a story others can feel.",
        revealTitle: "Helped Harbor remember",
        kidLine: "{{voyagerName}} made a choice Harbor won't forget.",
      },
      share: {
        title: "Capital · Harbor felt that",
        description: "{{voyagerName}} — {{scarLabel}}",
        textBlurb: "Capital Run Story · {{voyagerName}} — {{scarLabel}}",
      },
    },
  },
];

export const STORY_TEMPLATES_BY_PRIORITY = [...STORY_TEMPLATES].sort(
  (a, b) => b.priority - a.priority,
);
