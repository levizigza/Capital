import { isKilled } from "@/sre/flags";

function envFlag(name: string, whenTrue = "1"): boolean {
  try {
    return import.meta.env[name] === whenTrue;
  } catch {
    return false;
  }
}

export function capitalCommonsEnabled(): boolean {
  if (isKilled("capitalCommons")) return false;
  return envFlag("VITE_CAPITAL_COMMONS");
}
