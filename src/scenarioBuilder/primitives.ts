import type { PrimitiveKind, ScenarioPrimitive } from "./types";

let primitiveCounter = 0;

export function newPrimitiveId(prefix: string): string {
  primitiveCounter += 1;
  return `${prefix}_${Date.now()}_${primitiveCounter}`;
}

export function createPrimitive(
  kind: PrimitiveKind,
  label: string,
  data: ScenarioPrimitive["data"],
  id?: string,
): ScenarioPrimitive {
  return {
    id: id ?? newPrimitiveId(kind),
    kind,
    label,
    data,
  };
}

/** Human-readable labels for primitive kinds in the wizard UI. */
export const PRIMITIVE_KIND_LABELS: Record<PrimitiveKind, string> = {
  character: "Character",
  income: "Income",
  expense: "Expense",
  asset: "Asset",
  liability: "Liability",
  need: "Need",
  goal: "Goal",
  relationship: "Relationship",
  job: "Job",
  business: "Business",
  market: "Market",
  contract: "Contract",
  institution: "Institution",
  economic_event: "Economic event",
  probability: "Probability",
  time: "Time",
  decision: "Decision",
  consequence: "Consequence",
};

/** Allowed data keys per primitive kind — rejects scripting via unknown keys. */
export const PRIMITIVE_DATA_KEYS: Record<PrimitiveKind, readonly string[]> = {
  character: ["name", "ageBand", "dependents"],
  income: ["amount", "frequency", "source"],
  expense: ["amount", "bucket", "recurring"],
  asset: ["value", "liquid"],
  liability: ["balance", "apr", "minimumPayment"],
  need: ["priority", "monthlyCost"],
  goal: ["kind", "targetAmount", "horizonMonths"],
  relationship: ["role", "supportLevel"],
  job: ["title", "stability", "growthPotential"],
  business: ["stage", "revenue", "runwayMonths"],
  market: ["phase", "volatility"],
  contract: ["type", "monthlyCost", "termMonths"],
  institution: ["name", "trustLevel"],
  economic_event: ["kind", "severity", "probabilityScale"],
  probability: ["scale", "notes"],
  time: ["horizonMonths", "tick"],
  decision: ["prompt", "stakes"],
  consequence: ["outcome", "cashDelta", "debtDelta"],
};

export function validatePrimitiveData(
  primitive: ScenarioPrimitive,
): { ok: true } | { ok: false; message: string } {
  const allowed = new Set(PRIMITIVE_DATA_KEYS[primitive.kind]);
  for (const key of Object.keys(primitive.data)) {
    if (!allowed.has(key)) {
      return {
        ok: false,
        message: `Primitive "${primitive.label}" (${primitive.kind}) has unknown field "${key}".`,
      };
    }
  }
  return { ok: true };
}

export function summarizePrimitives(primitives: ScenarioPrimitive[]): string {
  const counts = new Map<PrimitiveKind, number>();
  for (const p of primitives) {
    counts.set(p.kind, (counts.get(p.kind) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([kind, count]) => `${PRIMITIVE_KIND_LABELS[kind]}×${count}`)
    .join(" · ");
}
