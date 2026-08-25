import { analytics } from "@/islands/analytics";

import type { WwydChallenge } from "./types";

export async function trackChallengeCreated(challenge: WwydChallenge): Promise<void> {
  await analytics.track("challenge_created", challengePayload(challenge));
}

export async function trackChallengeOpened(challenge: WwydChallenge): Promise<void> {
  await analytics.track("challenge_opened", challengePayload(challenge));
}

export async function trackChallengeAnswered(
  challenge: WwydChallenge,
  opts: { optionId: string; optionLabel: string; matched: boolean },
): Promise<void> {
  await analytics.track("challenge_answered", {
    ...challengePayload(challenge),
    optionId: opts.optionId,
    optionLabel: opts.optionLabel,
    matched: opts.matched,
  });
}

export async function trackChoiceMatch(challenge: WwydChallenge): Promise<void> {
  await analytics.track("choice_match", {
    ...challengePayload(challenge),
    responderOptionId: challenge.responderOptionId,
    originalOptionId: challenge.originalOptionId,
  });
}

export async function trackChoiceDivergence(challenge: WwydChallenge): Promise<void> {
  await analytics.track("choice_divergence", {
    ...challengePayload(challenge),
    responderOptionId: challenge.responderOptionId,
    originalOptionId: challenge.originalOptionId,
    responderLabel: challenge.options.find((o) => o.id === challenge.responderOptionId)?.label,
    originalLabel: challenge.originalChoiceLabel,
  });
}

function challengePayload(challenge: WwydChallenge): Record<string, unknown> {
  return {
    challengeId: challenge.id,
    decisionId: challenge.decisionId,
    runId: challenge.runId,
    timelineId: challenge.timelineId,
    entryIndex: challenge.entryIndex,
    optionCount: challenge.options.length,
  };
}
