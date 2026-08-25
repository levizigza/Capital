import { isKilled } from "@/sre/flags";

function envFlag(name: string, whenTrue = "1"): boolean {
  try {
    return import.meta.env[name] === whenTrue;
  } catch {
    return false;
  }
}

/** Feature flag — entire contextual reactions system. Off unless VITE_CONTEXTUAL_REACTIONS=1 and not killed. */
export function contextualReactionsEnabled(): boolean {
  if (isKilled("contextualReactions")) return false;
  return envFlag("VITE_CONTEXTUAL_REACTIONS");
}
