import { analytics } from "../analytics";

export type CommunitySeedEvent =
  | "community_felt_share_opened"
  | "community_share_completed"
  | "community_witness_stamped"
  | "community_alternate_started"
  | "community_alternate_completed"
  | "community_take_challenge_posted";

export async function trackCommunitySeed(
  name: CommunitySeedEvent,
  payload?: Record<string, string | number | boolean>,
): Promise<void> {
  try {
    await analytics.track(name, payload);
  } catch {
    /* analytics optional in tests */
  }
}
