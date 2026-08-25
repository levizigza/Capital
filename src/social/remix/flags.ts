import { isKilled } from "@/sre/flags";

function envFlag(name: string, whenTrue = "1"): boolean {
  try {
    return import.meta.env[name] === whenTrue;
  } catch {
    return false;
  }
}

/** Feature flag — Capital Remix Mode (MODIFY / REMIX). */
export function remixModeEnabled(): boolean {
  if (isKilled("remixMode")) return false;
  return envFlag("VITE_REMIX_MODE");
}
