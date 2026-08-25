import { ensureDeviceCreator } from "../store";

export type ReactorIdentity = {
  reactorId: string;
  source: "github" | "device";
  displayName?: string;
};

/** Resolve authenticated reactor id — GitHub user preferred, device creator fallback. */
export async function resolveReactorIdentity(
  displayName = "Player",
): Promise<ReactorIdentity | null> {
  try {
    const user = await window.spark.user();
    if (user?.id) {
      return {
        reactorId: `gh_${user.id}`,
        source: "github",
        displayName: user.login ?? displayName,
      };
    }
  } catch {
    /* spark unavailable */
  }

  try {
    const creator = ensureDeviceCreator(displayName);
    return {
      reactorId: creator.id,
      source: "device",
      displayName,
    };
  } catch {
    return null;
  }
}

export function resolveReactorIdentitySync(displayName = "Player"): ReactorIdentity | null {
  try {
    const creator = ensureDeviceCreator(displayName);
    return {
      reactorId: creator.id,
      source: "device",
      displayName,
    };
  } catch {
    return null;
  }
}
