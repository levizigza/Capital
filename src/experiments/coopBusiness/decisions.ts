import type { CoopBusinessState, CoopDecisionDefinition } from "./types";

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

/** Three decisions where no single role has the full picture. */
export const COOP_DECISIONS: CoopDecisionDefinition[] = [
  {
    id: "launch_pricing",
    title: "Launch-quarter pricing",
    prompt:
      "Set pricing for your first full quarter. Finance sees margins, Operations sees capacity, Marketing sees demand, People sees sales morale.",
    options: [
      { id: "hold_19", label: "Hold at $19", summary: "Keep current price — stable volume." },
      { id: "raise_22", label: "Raise to $22", summary: "Higher margin, Finance models some volume loss." },
      { id: "match_18", label: "Match competitor $18", summary: "Undercut pressure — volume up, margin down." },
      { id: "premium_24", label: "Premium $24", summary: "Brand play — needs Marketing + Ops alignment." },
    ],
    briefings: [
      {
        role: "finance",
        headline: "Margin runway is thin",
        details: [
          "Unit cost is $12. At $19 you keep 37% gross margin.",
          "Raising to $22 adds ~$40k/quarter if volume only drops 12%.",
          "Matching $18 compresses margin to 33% — runway shrinks 2 months.",
        ],
        preferredOptionId: "raise_22",
      },
      {
        role: "operations",
        headline: "Capacity limits upside",
        details: [
          "Line is at 78% capacity this quarter.",
          "Premium tier needs rework — adds 3 weeks lead time.",
          "Volume spike from $18 match requires $8k overtime you haven't budgeted.",
        ],
        preferredOptionId: "hold_19",
      },
      {
        role: "marketing",
        headline: "Demand signal is mixed",
        details: [
          "Focus groups love the product; price sensitivity peaks at $21 (not on the table).",
          "Competitor at $18 is winning comparison shoppers.",
          "Premium story tests well with 18% of segment — needs brand spend you don't have yet.",
        ],
        preferredOptionId: "hold_19",
      },
      {
        role: "people",
        headline: "Sales team is split",
        details: [
          "Two reps say they'll leave if you go premium without commission restructure.",
          "Team wants competitive pricing to hit quarterly bonus.",
          "Morale drops when Finance announces cuts after a price war.",
        ],
        preferredOptionId: "match_18",
      },
    ],
    applyChoice: (state, optionId) => {
      const next = { ...state };
      switch (optionId) {
        case "hold_19":
          next.cash += 15_000;
          next.brand += 5;
          break;
        case "raise_22":
          next.cash += 28_000;
          next.brand -= 3;
          next.morale -= 5;
          break;
        case "match_18":
          next.cash += 8_000;
          next.brand -= 8;
          next.morale += 4;
          next.runwayMonths -= 1;
          break;
        case "premium_24":
          next.cash += 10_000;
          next.brand += 12;
          next.capacity -= 10;
          next.morale -= 8;
          break;
        default:
          break;
      }
      next.morale = clamp(next.morale, 0, 100);
      next.brand = clamp(next.brand, 0, 100);
      next.capacity = clamp(next.capacity, 0, 100);
      return next;
    },
  },
  {
    id: "support_model",
    title: "Customer support model",
    prompt:
      "Support backlog is hurting retention. Only combining Finance cost, Ops SLA, Marketing NPS, and People burnout reveals the tradeoff.",
    options: [
      { id: "hire_inhouse", label: "Hire in-house team", summary: "Fixed cost, faster response." },
      { id: "outsource", label: "Outsource support", summary: "Variable cost, slower tier-2." },
      { id: "hybrid", label: "Hybrid rotation", summary: "Senior devs part-time + outsource nights." },
      { id: "delay", label: "Delay decision 90 days", summary: "Save cash — NPS may keep falling." },
    ],
    briefings: [
      {
        role: "finance",
        headline: "Fixed vs variable",
        details: [
          "In-house: $65k/yr + benefits (~$7k/mo loaded).",
          "Outsource: $4k/mo variable, scales with tickets.",
          "Hybrid saves ~$25k/yr vs full hire but adds management overhead.",
        ],
        preferredOptionId: "outsource",
      },
      {
        role: "operations",
        headline: "SLA and throughput",
        details: [
          "In-house cuts first-response time by 40%.",
          "Outsource adds 2-day delay on escalations — Ops absorbs rework.",
          "Hybrid covers nights/weekends without new FTE if rotation holds.",
        ],
        preferredOptionId: "hybrid",
      },
      {
        role: "marketing",
        headline: "NPS is slipping",
        details: [
          "NPS down 8 points last month; reviews cite slow support.",
          "Launch campaign paused until support story improves.",
          "Waiting 90 days risks viral negative review cluster.",
        ],
        preferredOptionId: "hire_inhouse",
      },
      {
        role: "people",
        headline: "Burnout on the floor",
        details: [
          "Engineering already covering tickets — velocity down 20%.",
          "One senior dev offered 20% rotation if recognized in comp.",
          "Outsource-only demoralizes team who hear 'you're replaceable'.",
        ],
        preferredOptionId: "hybrid",
      },
    ],
    applyChoice: (state, optionId) => {
      const next = { ...state };
      switch (optionId) {
        case "hire_inhouse":
          next.cash -= 21_000;
          next.brand += 10;
          next.morale += 6;
          break;
        case "outsource":
          next.cash -= 12_000;
          next.brand += 2;
          next.capacity += 5;
          break;
        case "hybrid":
          next.cash -= 15_000;
          next.brand += 8;
          next.morale += 10;
          next.capacity += 3;
          break;
        case "delay":
          next.cash += 5_000;
          next.brand -= 12;
          next.morale -= 6;
          break;
        default:
          break;
      }
      next.morale = clamp(next.morale, 0, 100);
      next.brand = clamp(next.brand, 0, 100);
      next.capacity = clamp(next.capacity, 0, 100);
      return next;
    },
  },
  {
    id: "online_channel",
    title: "Online sales channel",
    prompt:
      "Should you launch DTC e-commerce this quarter? Finance sees breakeven, Ops sees fulfillment, Marketing sees list, People sees hiring.",
    options: [
      { id: "launch_full", label: "Launch now", summary: "Invest upfront — capture demand." },
      { id: "pilot", label: "Limited pilot", summary: "Soft launch to email list only." },
      { id: "automate_first", label: "Automate warehouse first", summary: "Delay 1 quarter, fix fulfillment." },
      { id: "skip", label: "Skip this year", summary: "Focus wholesale only." },
    ],
    briefings: [
      {
        role: "finance",
        headline: "Breakeven is far",
        details: [
          "Full launch needs $50k upfront; base-case breakeven month 14.",
          "Pilot burns $18k with clearer kill switch at week 8.",
          "Automation capex $15k delays launch one quarter but improves unit economics 9%.",
        ],
        preferredOptionId: "pilot",
      },
      {
        role: "operations",
        headline: "Fulfillment ceiling",
        details: [
          "Warehouse handles 200 orders/day max without automation.",
          "Pilot stays under 80 orders/day — manageable with current staff.",
          "Full launch without automation guarantees missed SLAs in week 3.",
        ],
        preferredOptionId: "automate_first",
      },
      {
        role: "marketing",
        headline: "Owned audience ready",
        details: [
          "Email list 12k; modeled 3% conversion first month on pilot.",
          "Wholesale partners may react badly to DTC — need messaging.",
          "Waiting a year cedes narrative to competitor's DTC story.",
        ],
        preferredOptionId: "pilot",
      },
      {
        role: "people",
        headline: "Hiring clock ticking",
        details: [
          "Need 2 fulfillment hires within 6 weeks for full launch or overtime collapse.",
          "Pilot can use volunteers from retail team with stipend.",
          "Skip DTC — team relieved, but retail sees no growth path.",
        ],
        preferredOptionId: "pilot",
      },
    ],
    applyChoice: (state, optionId) => {
      const next = { ...state };
      switch (optionId) {
        case "launch_full":
          next.cash -= 50_000;
          next.brand += 15;
          next.capacity -= 15;
          next.morale -= 5;
          break;
        case "pilot":
          next.cash -= 18_000;
          next.brand += 10;
          next.morale += 4;
          break;
        case "automate_first":
          next.cash -= 15_000;
          next.capacity += 12;
          next.brand += 4;
          break;
        case "skip":
          next.cash += 8_000;
          next.brand -= 6;
          next.morale -= 3;
          break;
        default:
          break;
      }
      next.morale = clamp(next.morale, 0, 100);
      next.brand = clamp(next.brand, 0, 100);
      next.capacity = clamp(next.capacity, 0, 100);
      next.runwayMonths = clamp(Math.round(next.cash / 35_000), 1, 24);
      return next;
    },
  },
];

export function initialBusinessState(): CoopBusinessState {
  return {
    cash: 120_000,
    morale: 72,
    capacity: 78,
    brand: 55,
    runwayMonths: 6,
  };
}

export function scoreBusinessOutcome(state: CoopBusinessState): number {
  const cashScore = Math.min(1, state.cash / 150_000) * 0.3;
  const moraleScore = (state.morale / 100) * 0.25;
  const brandScore = (state.brand / 100) * 0.25;
  const runwayScore = Math.min(1, state.runwayMonths / 12) * 0.2;
  return Math.round((cashScore + moraleScore + brandScore + runwayScore) * 1000) / 1000;
}
