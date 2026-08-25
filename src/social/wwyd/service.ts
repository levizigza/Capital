import type { DecisionTimeline } from "@/islands/decisionTimeline";

import { generateWwydChallengeFromTimeline } from "./generator";
import {
  getWwydChallengeByDecisionId,
  getWwydChallengeById,
  saveWwydChallenge,
  updateWwydChallenge,
} from "./store";
import {
  trackChallengeAnswered,
  trackChallengeCreated,
  trackChallengeOpened,
  trackChoiceDivergence,
  trackChoiceMatch,
} from "./telemetry";
import type { WwydAnswerResult, WwydChallenge } from "./types";

export function createOrGetWwydChallenge(
  timeline: DecisionTimeline,
  entryIndex?: number,
): WwydChallenge | null {
  const generated = generateWwydChallengeFromTimeline(timeline, entryIndex);
  if (!generated) return null;

  const existing = getWwydChallengeByDecisionId(generated.decisionId);
  if (existing) return existing;

  const saved = saveWwydChallenge(generated, generated.decisionId);
  void trackChallengeCreated(saved);
  return saved;
}

export function openWwydChallenge(challengeId: string): WwydChallenge | null {
  const challenge = getWwydChallengeById(challengeId);
  if (!challenge) return null;
  if (challenge.openedAt) return challenge;

  const opened: WwydChallenge = {
    ...challenge,
    openedAt: new Date().toISOString(),
  };
  const next = updateWwydChallenge(opened);
  void trackChallengeOpened(next);
  return next;
}

export function answerWwydChallenge(
  challengeId: string,
  optionId: string,
): WwydAnswerResult {
  const challenge = getWwydChallengeById(challengeId);
  if (!challenge) {
    return { ok: false, code: "not_found", message: "Challenge not found." };
  }
  if (challenge.answeredAt) {
    return { ok: false, code: "already_answered", message: "Already answered." };
  }

  const option = challenge.options.find((o) => o.id === optionId);
  if (!option) {
    return { ok: false, code: "invalid_option", message: "Unknown option." };
  }

  const matched = optionId === challenge.originalOptionId;
  const now = new Date().toISOString();
  const divergenceNote = matched
    ? `You picked the same option as the original player. Same read — compare whether your reasoning matches theirs.`
    : `You picked "${option.label}". The original player picked "${challenge.originalChoiceLabel}". Different reads — compare reasoning, not a single "right" answer.`;

  const answered: WwydChallenge = {
    ...challenge,
    answeredAt: now,
    revealedAt: now,
    responderOptionId: optionId,
    comparison: {
      ...challenge.comparison,
      divergenceNote,
    },
  };

  const next = updateWwydChallenge(answered);
  void trackChallengeAnswered(next, {
    optionId,
    optionLabel: option.label,
    matched,
  });
  if (matched) void trackChoiceMatch(next);
  else void trackChoiceDivergence(next);

  return { ok: true, challenge: next, matched };
}

export { generateWwydChallenge, generateWwydChallengeFromTimeline } from "./generator";
