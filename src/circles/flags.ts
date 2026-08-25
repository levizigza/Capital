import { isKilled } from "@/sre/flags";

function envFlag(name: string, whenTrue = "1"): boolean {
  try {
    return import.meta.env[name] === whenTrue;
  } catch {
    return false;
  }
}

export function capitalCirclesEnabled(): boolean {
  if (isKilled("capitalCircles")) return false;
  return envFlag("VITE_CAPITAL_CIRCLES");
}
