import { useMemo, useState } from "react";

import { GameButton, GamePanel } from "@/game-ui";
import { COOP_ROLE_LABELS } from "./types";
import type { CoopExperimentSession } from "./types";
import { playerBriefings } from "./roles";
import { COOP_DECISIONS, scoreBusinessOutcome } from "./decisions";
import {
  advanceBriefing,
  castVote,
  completeCoopSession,
  continueAfterReveal,
  createCoopSession,
  getCurrentDecision,
  proceedToVote,
  startRound,
} from "./session";
import { computeCoopMetrics, exportCoopExperimentJson } from "./telemetry";

export type CoopBusinessExperimentViewProps = {
  onExit: () => void;
};

export function CoopBusinessExperimentView({ onExit }: CoopBusinessExperimentViewProps) {
  const [session, setSession] = useState<CoopExperimentSession | null>(null);
  const [playerCount, setPlayerCount] = useState(4);
  const [names, setNames] = useState(["", "", "", ""]);
  const [votePlayerIndex, setVotePlayerIndex] = useState(0);

  const decision = useMemo(
    () => (session ? getCurrentDecision(session) : null),
    [session],
  );

  const metrics = useMemo(
    () => (session ? computeCoopMetrics(session) : null),
    [session],
  );

  const briefingPlayer = session?.players[session.briefingPlayerIndex] ?? null;
  const votePlayer = session?.players[votePlayerIndex] ?? null;

  const handleStart = () => {
    const s = createCoopSession(playerCount, names);
    setSession(startRound(s));
    setVotePlayerIndex(0);
  };

  if (!session) {
    return (
      <div className="min-h-dvh bg-slate-950 text-slate-100 p-4" data-testid="coop-experiment">
        <div className="mx-auto max-w-lg space-y-4">
          <header>
            <h1 className="text-2xl font-black">Co-op Business Experiment</h1>
            <p className="text-sm text-slate-400 mt-1">
              Isolated prototype — 2–4 players, one business, asymmetric roles. Pass the device; talk
              out loud. No chat UI.
            </p>
          </header>
          <GamePanel title="Setup">
            <label className="text-xs text-slate-400 block mb-1">Players (2–4)</label>
            <input
              type="number"
              min={2}
              max={4}
              className="w-full rounded border border-slate-700 bg-slate-900 px-3 py-2 mb-3"
              value={playerCount}
              onChange={(e) => setPlayerCount(Number(e.target.value))}
            />
            {Array.from({ length: playerCount }).map((_, i) => (
              <input
                key={i}
                className="w-full rounded border border-slate-700 bg-slate-900 px-3 py-2 mb-2 text-sm"
                placeholder={`Player ${i + 1} name`}
                value={names[i] ?? ""}
                onChange={(e) => {
                  const next = [...names];
                  next[i] = e.target.value;
                  setNames(next);
                }}
              />
            ))}
            <GameButton variant="primary" className="mt-3 w-full" onClick={handleStart}>
              Start experiment
            </GameButton>
          </GamePanel>
          <GameButton variant="outline" size="sm" onClick={onExit}>
            Exit experiment
          </GameButton>
        </div>
      </div>
    );
  }

  if (session.phase === "debrief" && session.desireToPlayAgain != null) {
    return (
      <div className="min-h-dvh bg-slate-950 text-slate-100 p-4" data-testid="coop-debrief">
        <div className="mx-auto max-w-lg space-y-4">
          <h1 className="text-2xl font-black">Experiment complete</h1>
          <GamePanel title="Measured outcomes">
            <ul className="text-sm space-y-2 font-mono">
              <li>communication_prompts: {metrics?.communication_prompts_triggered}</li>
              <li>decision_disagreement: {metrics?.decision_disagreement_count}</li>
              <li>avg_decision_time_ms: {metrics?.avg_decision_time_ms ?? "—"}</li>
              <li>business_outcome: {metrics?.business_outcome_score}</li>
              <li>desire_to_play_again: {metrics?.desire_to_play_again}/5</li>
            </ul>
            <p className="text-xs text-slate-400 mt-3">
              Role contribution (aligned rounds): Finance {metrics?.role_contribution.finance} · Ops{" "}
              {metrics?.role_contribution.operations} · Mkt {metrics?.role_contribution.marketing} ·
              People {metrics?.role_contribution.people}
            </p>
          </GamePanel>
          <GameButton
            variant="secondary"
            onClick={() => {
              void navigator.clipboard.writeText(exportCoopExperimentJson(session));
            }}
          >
            Copy experiment JSON
          </GameButton>
          <GameButton variant="outline" onClick={onExit}>
            Exit
          </GameButton>
        </div>
      </div>
    );
  }

  if (session.phase === "debrief") {
    return (
      <div className="min-h-dvh bg-slate-950 text-slate-100 p-4">
        <div className="mx-auto max-w-lg space-y-4">
          <GamePanel title="Business outcome">
            <p className="text-3xl font-black text-emerald-400">
              Score: {scoreBusinessOutcome(session.business)}
            </p>
            <ul className="text-sm mt-3 space-y-1 text-slate-300">
              <li>Cash: ${session.business.cash.toLocaleString()}</li>
              <li>Morale: {session.business.morale}</li>
              <li>Brand: {session.business.brand}</li>
              <li>Capacity: {session.business.capacity}%</li>
              <li>Runway: {session.business.runwayMonths} mo</li>
            </ul>
          </GamePanel>
          <GamePanel title="Desire to play again?">
            <p className="text-xs text-slate-400 mb-2">1 = no · 5 = definitely</p>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <GameButton
                  key={n}
                  variant="primary"
                  size="sm"
                  onClick={() => setSession(completeCoopSession(session, n))}
                >
                  {n}
                </GameButton>
              ))}
            </div>
          </GamePanel>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-slate-950 text-slate-100 p-4" data-testid="coop-session">
      <div className="mx-auto max-w-lg space-y-4">
        <header className="flex justify-between items-start gap-2">
          <div>
            <h1 className="text-xl font-black">
              Round {session.roundIndex + 1}/{COOP_DECISIONS.length}
            </h1>
            <p className="text-xs text-slate-400">{decision?.title}</p>
          </div>
          <GameButton variant="ghost" size="sm" onClick={onExit}>
            Exit
          </GameButton>
        </header>

        <div className="grid grid-cols-4 gap-1 text-[10px] text-center text-slate-400">
          <span>Cash ${Math.round(session.business.cash / 1000)}k</span>
          <span>Morale {session.business.morale}</span>
          <span>Brand {session.business.brand}</span>
          <span>Cap {session.business.capacity}%</span>
        </div>

        {session.phase === "briefing" && briefingPlayer && decision ? (
          <GamePanel title={`Private briefing — ${briefingPlayer.name} only`}>
            <p className="text-xs text-amber-300 mb-3">
              Others cannot see this screen. Pass the device when ready.
            </p>
            {playerBriefings(briefingPlayer, decision.briefings).map((b) => (
              <div key={b.role} className="mb-4">
                <div className="font-bold">
                  {COOP_ROLE_LABELS[b.role].icon} {COOP_ROLE_LABELS[b.role].title}
                </div>
                <p className="text-sm mt-1">{b.headline}</p>
                <ul className="text-xs text-slate-400 mt-2 list-disc pl-4">
                  {b.details.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
              </div>
            ))}
            <GameButton
              variant="primary"
              className="w-full"
              onClick={() => setSession(advanceBriefing(session))}
            >
              Ready — pass device
            </GameButton>
          </GamePanel>
        ) : null}

        {session.phase === "communicate" ? (
          <GamePanel title="Communication prompt" data-testid="coop-communicate">
            <p className="text-sm leading-relaxed">
              <strong>No single role had the full picture.</strong> Before voting, talk out loud:
              each player shares the headline from their private briefing. This prompt is measured as
              cooperative communication — there is no in-game chat.
            </p>
            <GameButton
              variant="primary"
              className="w-full mt-4"
              onClick={() => {
                setVotePlayerIndex(0);
                setSession(proceedToVote(session));
              }}
            >
              We&apos;ve discussed — proceed to vote
            </GameButton>
          </GamePanel>
        ) : null}

        {session.phase === "vote" && votePlayer && decision ? (
          <GamePanel title={`Private vote — ${votePlayer.name}`}>
            <p className="text-xs text-slate-400 mb-3">{decision.prompt}</p>
            <div className="space-y-2">
              {decision.options.map((opt) => (
                <GameButton
                  key={opt.id}
                  variant="outline"
                  className="w-full text-left h-auto py-2"
                  onClick={() => {
                    const next = castVote(session, votePlayer.id, opt.id);
                    if (next.phase === "vote" && next.pendingVotes.length < next.players.length) {
                      setVotePlayerIndex((i) => i + 1);
                    }
                    setSession(next);
                  }}
                >
                  <span className="font-bold">{opt.label}</span>
                  <span className="block text-xs text-slate-400 font-normal">{opt.summary}</span>
                </GameButton>
              ))}
            </div>
          </GamePanel>
        ) : null}

        {session.phase === "reveal" && session.rounds.length > 0 ? (
          <GamePanel title="Decision reveal">
            {(() => {
              const last = session.rounds[session.rounds.length - 1]!;
              const picked = decision?.options.find((o) => o.id === last.winningOptionId);
              return (
                <>
                  {last.hadDisagreement ? (
                    <p className="text-sm text-amber-300 mb-2" data-testid="coop-disagreement">
                      Players disagreed — another human helped resolve this ({last.votes.length}{" "}
                      different picks).
                    </p>
                  ) : (
                    <p className="text-sm text-emerald-300 mb-2">Unanimous choice.</p>
                  )}
                  <p className="font-bold">{picked?.label}</p>
                  <p className="text-xs text-slate-400 mt-2">{picked?.summary}</p>
                  <p className="text-xs text-slate-500 mt-3">
                    Decision time: {Math.round(last.decisionTimeMs / 1000)}s
                  </p>
                </>
              );
            })()}
            <GameButton
              variant="primary"
              className="w-full mt-4"
              onClick={() => setSession(continueAfterReveal(session))}
            >
              {session.roundIndex >= COOP_DECISIONS.length ? "See results" : "Next decision"}
            </GameButton>
          </GamePanel>
        ) : null}
      </div>
    </div>
  );
}
