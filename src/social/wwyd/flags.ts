import { isKilled } from "@/sre/flags";

function envFlag(name: string, whenTrue = "1"): boolean {
  try {
    return import.meta.env[name] === whenTrue;
  } catch {
    return false;
  }
}

/** Feature flag — What Would You Do? prototype. Off unless VITE_WWYD=1 and not killed. */
export function wwydEnabled(): boolean {
  if (isKilled("wwyd")) return false;
  return envFlag("VITE_WWYD");
}
