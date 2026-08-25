import type { CoopExperimentMetrics, CoopTelemetryRecord, CoopTelemetryEvent } from "./types";
import { COOP_EXPERIMENT_STORE_KEY, COOP_ROLES } from "./types";
import type { CoopExperimentSession } from "./types";
import { scoreBusinessOutcome } from "./decisions";

const MAX_EVENTS = 2000;

function readEvents(): CoopTelemetryRecord[] {
  try {
    const raw = localStorage.getItem(COOP_EXPERIMENT_STORE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as { events?: CoopTelemetryRecord[] };
    return Array.isArray(parsed.events) ? parsed.events : [];
  } catch {
    return [];
  }
}

function writeEvents(events: CoopTelemetryRecord[]): void {
  localStorage.setItem(
    COOP_EXPERIMENT_STORE_KEY,
    JSON.stringify({ schemaVersion: 1, updatedAt: new Date().toISOString(), events }),
  );
}

export async function trackCoopEvent(
  event: CoopTelemetryEvent,
  sessionId: string,
  payload?: Record<string, string | number | boolean>,
): Promise<void> {
  const record: CoopTelemetryRecord = {
    id: `ce_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    event,
    sessionId,
    ts: new Date().toISOString(),
    payload,
  };
  const events = readEvents();
  events.unshift(record);
  writeEvents(events.slice(0, MAX_EVENTS));
}

export function listCoopTelemetry(sessionId?: string): CoopTelemetryRecord[] {
  const events = readEvents();
  return sessionId ? events.filter((e) => e.sessionId === sessionId) : events;
}

export function computeCoopMetrics(session: CoopExperimentSession): CoopExperimentMetrics {
  const roleContribution: CoopExperimentMetrics["role_contribution"] = {
    finance: 0,
    operations: 0,
    marketing: 0,
    people: 0,
  };

  for (const round of session.rounds) {
    for (const role of round.alignedRoles) {
      roleContribution[role] += 1;
    }
  }

  const disagreementCount = session.rounds.filter((r) => r.hadDisagreement).length;
  const times = session.rounds.map((r) => r.decisionTimeMs).filter((t) => t > 0);
  const avgDecisionTime =
    times.length > 0 ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : null;

  return {
    communication_prompts_triggered: session.communicationPromptsTotal,
    decision_disagreement_count: disagreementCount,
    avg_decision_time_ms: avgDecisionTime,
    role_contribution: roleContribution,
    business_outcome_score: scoreBusinessOutcome(session.business),
    desire_to_play_again: session.desireToPlayAgain,
    rounds_completed: session.rounds.length,
    sessions: 1,
  };
}

export function aggregateCoopMetricsFromSessions(sessions: CoopExperimentSession[]): CoopExperimentMetrics {
  if (sessions.length === 0) {
    return {
      communication_prompts_triggered: 0,
      decision_disagreement_count: 0,
      avg_decision_time_ms: null,
      role_contribution: Object.fromEntries(COOP_ROLES.map((r) => [r, 0])) as CoopExperimentMetrics["role_contribution"],
      business_outcome_score: null,
      desire_to_play_again: null,
      rounds_completed: 0,
      sessions: 0,
    };
  }

  const perSession = sessions.map(computeCoopMetrics);
  const avgTime =
    perSession.filter((m) => m.avg_decision_time_ms != null).length > 0
      ? Math.round(
          perSession
            .filter((m) => m.avg_decision_time_ms != null)
            .reduce((sum, m) => sum + (m.avg_decision_time_ms ?? 0), 0) /
            perSession.filter((m) => m.avg_decision_time_ms != null).length,
        )
      : null;

  const desire =
    perSession.filter((m) => m.desire_to_play_again != null).length > 0
      ? Math.round(
          (perSession
            .filter((m) => m.desire_to_play_again != null)
            .reduce((sum, m) => sum + (m.desire_to_play_again ?? 0), 0) /
            perSession.filter((m) => m.desire_to_play_again != null).length) *
            10,
        ) / 10
      : null;

  const roleContribution = Object.fromEntries(
    COOP_ROLES.map((role) => [
      role,
      Math.round(
        (perSession.reduce((sum, m) => sum + m.role_contribution[role], 0) / perSession.length) * 10,
      ) / 10,
    ]),
  ) as CoopExperimentMetrics["role_contribution"];

  return {
    communication_prompts_triggered: Math.round(
      perSession.reduce((s, m) => s + m.communication_prompts_triggered, 0) / perSession.length,
    ),
    decision_disagreement_count: Math.round(
      perSession.reduce((s, m) => s + m.decision_disagreement_count, 0) / perSession.length,
    ),
    avg_decision_time_ms: avgTime,
    role_contribution: roleContribution,
    business_outcome_score:
      Math.round(
        (perSession.reduce((s, m) => s + (m.business_outcome_score ?? 0), 0) / perSession.length) * 1000,
      ) / 1000,
    desire_to_play_again: desire,
    rounds_completed: Math.round(
      perSession.reduce((s, m) => s + m.rounds_completed, 0) / perSession.length,
    ),
    sessions: sessions.length,
  };
}

export function exportCoopExperimentJson(session: CoopExperimentSession): string {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      session,
      metrics: computeCoopMetrics(session),
      telemetry: listCoopTelemetry(session.sessionId),
    },
    null,
    2,
  );
}
