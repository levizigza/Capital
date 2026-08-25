import { COOP_DECISIONS, initialBusinessState, scoreBusinessOutcome } from "./decisions";
import { assignRoles } from "./roles";
import type {
  CoopExperimentSession,
  CoopRoundRecord,
  CoopRole,
  CoopVote,
} from "./types";
import { COOP_ROLES } from "./types";
import { trackCoopEvent } from "./telemetry";

function newSessionId(): string {
  return `coop_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function createCoopSession(playerCount: number, names: string[]): CoopExperimentSession {
  const session: CoopExperimentSession = {
    sessionId: newSessionId(),
    startedAt: new Date().toISOString(),
    playerCount,
    players: assignRoles(playerCount, names),
    phase: "setup",
    roundIndex: 0,
    briefingPlayerIndex: 0,
    business: initialBusinessState(),
    rounds: [],
    roundStartedAt: null,
    pendingVotes: [],
    communicationPromptsTotal: 0,
    completedAt: null,
    desireToPlayAgain: null,
  };
  void trackCoopEvent("coop_experiment_started", session.sessionId, { playerCount });
  return session;
}

export function startRound(session: CoopExperimentSession): CoopExperimentSession {
  if (session.roundIndex >= COOP_DECISIONS.length) return session;
  return {
    ...session,
    phase: "briefing",
    briefingPlayerIndex: 0,
    roundStartedAt: new Date().toISOString(),
    pendingVotes: [],
  };
}

export function advanceBriefing(session: CoopExperimentSession): CoopExperimentSession {
  const nextIndex = session.briefingPlayerIndex + 1;
  void trackCoopEvent("coop_private_briefing_viewed", session.sessionId, {
    playerIndex: session.briefingPlayerIndex,
    roundIndex: session.roundIndex,
  });

  if (nextIndex >= session.players.length) {
    const withPrompt = triggerCommunicationPrompt(session);
    return { ...withPrompt, phase: "communicate" };
  }
  return { ...session, briefingPlayerIndex: nextIndex };
}

export function triggerCommunicationPrompt(session: CoopExperimentSession): CoopExperimentSession {
  void trackCoopEvent("coop_communication_prompt_triggered", session.sessionId, {
    roundIndex: session.roundIndex,
    total: session.communicationPromptsTotal + 1,
  });
  return {
    ...session,
    communicationPromptsTotal: session.communicationPromptsTotal + 1,
  };
}

export function proceedToVote(session: CoopExperimentSession): CoopExperimentSession {
  const withPrompt =
    session.phase === "communicate" ? session : triggerCommunicationPrompt(session);
  return { ...withPrompt, phase: "vote", pendingVotes: [] };
}

export function castVote(
  session: CoopExperimentSession,
  playerId: string,
  optionId: string,
): CoopExperimentSession {
  const vote: CoopVote = {
    playerId,
    optionId,
    votedAt: new Date().toISOString(),
  };
  void trackCoopEvent("coop_decision_vote", session.sessionId, {
    roundIndex: session.roundIndex,
    optionId,
    playerId,
  });

  const pendingVotes = [...session.pendingVotes.filter((v) => v.playerId !== playerId), vote];

  if (pendingVotes.length >= session.players.length) {
    return resolveVotes({ ...session, pendingVotes });
  }
  return { ...session, pendingVotes };
}

function pickWinner(votes: CoopVote[]): string {
  const counts = new Map<string, number>();
  for (const v of votes) {
    counts.set(v.optionId, (counts.get(v.optionId) ?? 0) + 1);
  }
  let best = votes[0]!.optionId;
  let bestCount = 0;
  for (const [id, count] of counts) {
    if (count > bestCount) {
      best = id;
      bestCount = count;
    }
  }
  return best;
}

function resolveVotes(session: CoopExperimentSession): CoopExperimentSession {
  const decision = COOP_DECISIONS[session.roundIndex];
  if (!decision) return session;

  const uniqueOptions = new Set(session.pendingVotes.map((v) => v.optionId));
  const hadDisagreement = uniqueOptions.size > 1;

  let prompts = session.communicationPromptsTotal;
  if (hadDisagreement) {
    void trackCoopEvent("coop_decision_disagreement", session.sessionId, {
      roundIndex: session.roundIndex,
      voteSpread: uniqueOptions.size,
    });
    void trackCoopEvent("coop_communication_prompt_triggered", session.sessionId, {
      roundIndex: session.roundIndex,
      reason: "disagreement",
    });
    prompts += 1;
  }

  const winningOptionId = pickWinner(session.pendingVotes);
  const businessStateAfter = decision.applyChoice(session.business, winningOptionId);

  const alignedRoles: CoopRole[] = decision.briefings
    .filter((b) => b.preferredOptionId === winningOptionId)
    .map((b) => b.role);

  const resolvedAt = new Date().toISOString();
  const decisionTimeMs = session.roundStartedAt
    ? Date.parse(resolvedAt) - Date.parse(session.roundStartedAt)
    : 0;

  const round: CoopRoundRecord = {
    decisionId: decision.id,
    startedAt: session.roundStartedAt ?? resolvedAt,
    resolvedAt,
    decisionTimeMs,
    votes: session.pendingVotes,
    hadDisagreement,
    communicationPromptsTriggered: prompts - session.communicationPromptsTotal,
    winningOptionId,
    businessStateAfter,
    alignedRoles,
  };

  void trackCoopEvent("coop_decision_resolved", session.sessionId, {
    roundIndex: session.roundIndex,
    winningOptionId,
    hadDisagreement,
    decisionTimeMs,
  });

  const nextRoundIndex = session.roundIndex + 1;
  const done = nextRoundIndex >= COOP_DECISIONS.length;

  return {
    ...session,
    communicationPromptsTotal: prompts,
    business: businessStateAfter,
    rounds: [...session.rounds, round],
    roundIndex: nextRoundIndex,
    phase: done ? "debrief" : "reveal",
    pendingVotes: [],
    roundStartedAt: null,
    completedAt: done ? resolvedAt : null,
  };
}

export function continueAfterReveal(session: CoopExperimentSession): CoopExperimentSession {
  if (session.phase !== "reveal") return session;
  return startRound(session);
}

export function completeCoopSession(
  session: CoopExperimentSession,
  desireToPlayAgain: number,
): CoopExperimentSession {
  const clamped = Math.min(5, Math.max(1, Math.round(desireToPlayAgain)));
  void trackCoopEvent("coop_experiment_completed", session.sessionId, {
    desireToPlayAgain: clamped,
    businessOutcomeScore: scoreBusinessOutcome(session.business),
    communicationPrompts: session.communicationPromptsTotal,
  });
  return {
    ...session,
    desireToPlayAgain: clamped,
    completedAt: new Date().toISOString(),
    phase: "debrief",
  };
}

export function getCurrentDecision(session: CoopExperimentSession) {
  return COOP_DECISIONS[session.roundIndex] ?? null;
}

export { COOP_DECISIONS, scoreBusinessOutcome, initialBusinessState };
