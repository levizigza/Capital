import { CHARACTER_GOALS, REMIX_PARAMETER_BOUNDS } from "../parameters";
import { validatePrimitiveData } from "../primitives";
import { compileDraftToLevel } from "../compile";
import { monthlyEconomics, validateScenarioDraft } from "../validation";
import type { ScenarioDraft } from "../types";
import type { PublishGateCheckId, ValidationFailure } from "./types";

const BLOCKED_CONTENT_PATTERNS: { pattern: RegExp; message: string }[] = [
  { pattern: /<script\b/i, message: "Script tags are not allowed in scenario text." },
  { pattern: /javascript:/i, message: "JavaScript URLs are not allowed." },
  { pattern: /onerror\s=/i, message: "Inline event handlers are not allowed." },
  { pattern: /<\/?iframe/i, message: "Embedded frames are not allowed." },
  { pattern: /\bf[u\*]ck\b/i, message: "Remove profanity from scenario text." },
  { pattern: /\bsh[i\*]t\b/i, message: "Remove profanity from scenario text." },
];

const VALID_INCOME_SOURCES = new Set(["job", "business", "side", "benefits", "other"]);
const VALID_GOAL_KINDS = new Set(CHARACTER_GOALS);

function textFields(draft: ScenarioDraft): { field: string; value: string }[] {
  const fields = [
    { field: "title", value: draft.title },
    { field: "description", value: draft.description },
    { field: "characterName", value: draft.characterName },
  ];
  for (const p of draft.primitives) {
    fields.push({ field: `primitive:${p.id}`, value: p.label });
    for (const [key, val] of Object.entries(p.data)) {
      if (typeof val === "string") {
        fields.push({ field: `primitive:${p.id}.${key}`, value: val });
      }
    }
  }
  return fields;
}

export function checkSchema(draft: ScenarioDraft): ValidationFailure[] {
  const failures: ValidationFailure[] = [];
  const result = validateScenarioDraft(draft);
  if (!result.ok) {
    for (const issue of result.issues) {
      failures.push({
        checkId: "schema",
        field: issue.field,
        message: issue.message,
      });
    }
    return failures;
  }

  try {
    compileDraftToLevel(result.draft);
  } catch (e) {
    failures.push({
      checkId: "schema",
      message: e instanceof Error ? e.message : "Scenario could not compile to a playable level.",
    });
  }

  return failures;
}

export function checkDecisionsReachable(draft: ScenarioDraft): ValidationFailure[] {
  const failures: ValidationFailure[] = [];
  const decisions = draft.primitives.filter((p) => p.kind === "decision");
  const consequences = draft.primitives.filter((p) => p.kind === "consequence");

  if (decisions.length === 0) {
    return failures;
  }

  if (consequences.length === 0) {
    failures.push({
      checkId: "decisions_reachable",
      message:
        "Your scenario includes decisions but no consequences — add at least one Consequence primitive so choices resolve.",
    });
    return failures;
  }

  for (const decision of decisions) {
    const prompt = decision.data.prompt?.toString().trim();
    if (!prompt) {
      failures.push({
        checkId: "decisions_reachable",
        field: decision.id,
        message: `Decision "${decision.label}" needs a prompt so players know what they are choosing.`,
      });
    }
  }

  if (consequences.length < decisions.length) {
    failures.push({
      checkId: "decisions_reachable",
      message: `You have ${decisions.length} decision(s) but only ${consequences.length} consequence(s) — each decision path needs a reachable outcome.`,
    });
  }

  return failures;
}

export function checkReferences(draft: ScenarioDraft): ValidationFailure[] {
  const failures: ValidationFailure[] = [];
  const ids = new Set<string>();

  for (const primitive of draft.primitives) {
    if (ids.has(primitive.id)) {
      failures.push({
        checkId: "references",
        field: primitive.id,
        message: `Duplicate primitive id "${primitive.id}" — every primitive needs a unique id.`,
      });
    }
    ids.add(primitive.id);

    const dataCheck = validatePrimitiveData(primitive);
    if (!dataCheck.ok) {
      failures.push({
        checkId: "references",
        field: primitive.id,
        message: dataCheck.message,
      });
    }

    if (primitive.kind === "goal") {
      const kind = primitive.data.kind?.toString();
      if (kind && !VALID_GOAL_KINDS.has(kind as (typeof CHARACTER_GOALS)[number])) {
        failures.push({
          checkId: "references",
          field: primitive.id,
          message: `Goal "${primitive.label}" references unknown goal kind "${kind}".`,
        });
      }
    }

    if (primitive.kind === "income") {
      const source = primitive.data.source?.toString();
      if (source && !VALID_INCOME_SOURCES.has(source)) {
        failures.push({
          checkId: "references",
          field: primitive.id,
          message: `Income "${primitive.label}" has unsupported source "${source}".`,
        });
      }
    }

    if (primitive.kind === "consequence") {
      const cashDelta = primitive.data.cashDelta;
      const debtDelta = primitive.data.debtDelta;
      if (typeof cashDelta === "number" && !Number.isFinite(cashDelta)) {
        failures.push({
          checkId: "references",
          field: primitive.id,
          message: `Consequence "${primitive.label}" has an invalid cash change.`,
        });
      }
      if (typeof debtDelta === "number" && !Number.isFinite(debtDelta)) {
        failures.push({
          checkId: "references",
          field: primitive.id,
          message: `Consequence "${primitive.label}" has an invalid debt change.`,
        });
      }
    }
  }

  for (const expense of draft.parameters.selectedExpenses) {
    if (!expense.label.trim()) {
      failures.push({
        checkId: "references",
        field: "selectedExpenses",
        message: "Every expense needs a label.",
      });
    }
  }

  const characterGoals = draft.primitives.filter((p) => p.kind === "character");
  if (characterGoals.length === 0) {
    failures.push({
      checkId: "references",
      message: "Add a Character primitive so the scenario has a protagonist.",
    });
  }

  return failures;
}

export function checkEconomicBounds(draft: ScenarioDraft): ValidationFailure[] {
  const failures: ValidationFailure[] = [];
  const params = draft.parameters;

  if (!Number.isFinite(params.salary) || params.salary <= 0) {
    failures.push({
      checkId: "economic_bounds",
      field: "salary",
      message: "Salary must be a positive number.",
    });
  }

  const { monthlyNet, monthlyOut } = monthlyEconomics(params);
  if (!Number.isFinite(monthlyNet) || !Number.isFinite(monthlyOut)) {
    failures.push({
      checkId: "economic_bounds",
      message: "Monthly economics produced invalid numbers — check expenses and debt.",
    });
    return failures;
  }

  let cash = params.startingCash;
  let debt = params.debt;
  const stressMonths = 12;
  const eventStress = params.eventProbabilityScale;

  for (let month = 0; month < stressMonths; month += 1) {
    cash += monthlyNet;
    debt += (debt * (params.interestRate / 100)) / 12;

    if (eventStress > 1.2 && month % 3 === 0) {
      cash -= 15 * eventStress;
    }

    if (!Number.isFinite(cash) || !Number.isFinite(debt)) {
      failures.push({
        checkId: "economic_bounds",
        message: "Economic simulation reached an unsupported value (not a number).",
      });
      break;
    }

    if (cash < -500) {
      failures.push({
        checkId: "economic_bounds",
        message:
          "Under stress, cash falls below supported limits — soften expenses, debt, or event probability.",
      });
      break;
    }

    if (debt > REMIX_PARAMETER_BOUNDS.debt.max * 1.5) {
      failures.push({
        checkId: "economic_bounds",
        message: "Under stress, debt exceeds supported limits — lower starting debt or interest rate.",
      });
      break;
    }
  }

  return failures;
}

export function checkPlaytestCompleted(draft: ScenarioDraft): ValidationFailure[] {
  const runs = draft.publication?.completedTestRuns ?? 0;
  if (runs < 1) {
    return [
      {
        checkId: "playtest_completed",
        message: "Run at least one playtest before submitting for public publishing.",
      },
    ];
  }
  return [];
}

export function checkContentSafety(draft: ScenarioDraft): ValidationFailure[] {
  const failures: ValidationFailure[] = [];

  for (const { field, value } of textFields(draft)) {
    for (const { pattern, message } of BLOCKED_CONTENT_PATTERNS) {
      if (pattern.test(value)) {
        failures.push({ checkId: "content_safety", field, message });
        break;
      }
    }
  }

  if (draft.title.trim().length > 0 && draft.title === draft.title.toUpperCase() && draft.title.length > 12) {
    failures.push({
      checkId: "content_safety",
      field: "title",
      message: "Title is all caps — use normal capitalization for readability.",
    });
  }

  return failures;
}

export function checkMetadata(draft: ScenarioDraft): ValidationFailure[] {
  const failures: ValidationFailure[] = [];

  if (!draft.title.trim()) {
    failures.push({ checkId: "metadata", field: "title", message: "Add a scenario title." });
  }
  if (draft.description.trim().length < 20) {
    failures.push({
      checkId: "metadata",
      field: "description",
      message: "Write a description of at least 20 characters so players understand the story.",
    });
  }
  if (!draft.characterName.trim()) {
    failures.push({
      checkId: "metadata",
      field: "characterName",
      message: "Name your main character.",
    });
  }
  if (!draft.icon.trim()) {
    failures.push({ checkId: "metadata", field: "icon", message: "Choose an icon for your scenario." });
  }
  if (!draft.ownerId.trim() || !draft.ownerName.trim()) {
    failures.push({
      checkId: "metadata",
      message: "Creator identity is missing — reload and try again.",
    });
  }
  if (!draft.templateId) {
    failures.push({ checkId: "metadata", field: "templateId", message: "Scenario template is missing." });
  }

  return failures;
}

export function runPublishGateCheck(
  checkId: PublishGateCheckId,
  draft: ScenarioDraft,
): ValidationFailure[] {
  switch (checkId) {
    case "schema":
      return checkSchema(draft);
    case "decisions_reachable":
      return checkDecisionsReachable(draft);
    case "references":
      return checkReferences(draft);
    case "economic_bounds":
      return checkEconomicBounds(draft);
    case "playtest_completed":
      return checkPlaytestCompleted(draft);
    case "content_safety":
      return checkContentSafety(draft);
    case "metadata":
      return checkMetadata(draft);
    default:
      return [];
  }
}
