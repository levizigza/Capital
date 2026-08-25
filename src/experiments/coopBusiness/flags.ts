import { isKilled } from "@/sre/flags";

function envFlag(name: string, whenTrue = "1"): boolean {
  try {
    return import.meta.env[name] === whenTrue;
  } catch {
    return false;
  }
}

/** Isolated experiment — never on in production builds by default. */
export function coopBusinessExperimentEnabled(): boolean {
  if (isKilled("coopBusinessExperiment")) return false;
  return envFlag("VITE_COOP_BUSINESS_EXPERIMENT");
}

export function shouldLaunchCoopExperimentFromUrl(): boolean {
  if (!coopBusinessExperimentEnabled()) return false;
  try {
    return new URLSearchParams(window.location.search).get("experiment") === "coop-business";
  } catch {
    return false;
  }
}
