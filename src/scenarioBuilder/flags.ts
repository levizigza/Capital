import { isKilled } from "@/sre/flags";

function envFlag(name: string, whenTrue = "1"): boolean {
  try {
    return import.meta.env[name] === whenTrue;
  } catch {
    return false;
  }
}

export function scenarioBuilderEnabled(): boolean {
  if (isKilled("scenarioBuilder")) return false;
  return envFlag("VITE_SCENARIO_BUILDER");
}
