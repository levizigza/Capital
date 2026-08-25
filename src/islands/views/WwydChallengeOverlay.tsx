/**
 * What Would You Do? — decision challenge overlay.
 * Original choice hidden until the responder picks; then reveal + neutral comparison.
 */

import { useEffect, useState } from "react";

import { GameButton } from "@/game-ui";
import { GameModal } from "@/game-ui/components/GameModal";
import type { WwydChallenge } from "@/social/wwyd";
import { answerWwydChallenge, openWwydChallenge } from "@/social/wwyd";
import { useOverlayEscape } from "./useOverlayEscape";

type Props = {
  challenge: WwydChallenge;
  onClose: () => void;
};

type Phase = "choose" | "reveal";

export function WwydChallengeOverlay({ challenge: initial, onClose }: Props) {
  const [challenge, setChallenge] = useState(initial);
  const [phase, setPhase] = useState<Phase>(initial.answeredAt ? "reveal" : "choose");
  const [selectedId, setSelectedId] = useState<string | null>(
    initial.responderOptionId ?? null,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useOverlayEscape(onClose);

  useEffect(() => {
    const opened = openWwydChallenge(initial.id);
    if (opened) setChallenge(opened);
  }, [initial.id]);

  const submitChoice = async () => {
    if (!selectedId || phase !== "choose") return;
    setBusy(true);
    setError(null);
    const result = answerWwydChallenge(challenge.id, selectedId);
    setBusy(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setChallenge(result.challenge);
    setPhase("reveal");
  };

  const originalOption = challenge.options.find((o) => o.id === challenge.originalOptionId);
  const responderOption = challenge.options.find((o) => o.id === challenge.responderOptionId);

  return (
    <GameModal
      open
      onClose={onClose}
      title={phase === "choose" ? "What Would You Do?" : "Original choice revealed"}
      maxWidth="lg"
      footer={
        <div className="flex flex-wrap gap-2 justify-end w-full">
          {phase === "choose" ? (
            <GameButton
              onClick={() => void submitChoice()}
              disabled={!selectedId || busy}
              data-testid="wwyd-submit"
            >
              {busy ? "Submitting…" : "Lock in my choice"}
            </GameButton>
          ) : (
            <GameButton onClick={onClose} data-testid="wwyd-close">
              Done
            </GameButton>
          )}
          {phase === "choose" ? (
            <GameButton variant="ghost" onClick={onClose}>
              Skip
            </GameButton>
          ) : null}
        </div>
      }
    >
      <div className="space-y-4 text-left" data-testid="wwyd-challenge">
        <p className="text-sm text-muted-foreground">
          {phase === "choose"
            ? "Pick what you would do with only the information the original player had. Their choice stays hidden until you commit."
            : "Compare reads — Capital does not declare a universal correct answer here."}
        </p>

        <section aria-labelledby="wwyd-situation">
          <h3 id="wwyd-situation" className="text-xs font-semibold uppercase tracking-wide text-gray-600">
            Situation
          </h3>
          <p className="mt-1 text-base font-medium text-gray-900">{challenge.situation}</p>
        </section>

        <section aria-labelledby="wwyd-known">
          <h3 id="wwyd-known" className="text-xs font-semibold uppercase tracking-wide text-gray-600">
            What the original player knew
          </h3>
          <p className="mt-1 text-sm text-gray-600">{challenge.knownInformation.contextLine}</p>
          {challenge.knownInformation.stateLines.length > 0 ? (
            <ul className="mt-2 grid gap-1 text-sm text-gray-700 list-disc pl-5">
              {challenge.knownInformation.stateLines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          ) : null}
          {challenge.knownInformation.note ? (
            <p className="mt-2 text-xs text-gray-500">{challenge.knownInformation.note}</p>
          ) : null}
        </section>

        {phase === "choose" ? (
          <section aria-labelledby="wwyd-options">
            <h3 id="wwyd-options" className="text-xs font-semibold uppercase tracking-wide text-gray-600">
              Your choice
            </h3>
            <div
              role="radiogroup"
              aria-labelledby="wwyd-options"
              className="mt-2 grid gap-2"
            >
              {challenge.options.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={selectedId === option.id}
                  data-testid={`wwyd-option-${option.id}`}
                  onClick={() => setSelectedId(option.id)}
                  className={`rounded-xl border px-3 py-2 text-left text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 ${
                    selectedId === option.id
                      ? "border-indigo-500 bg-indigo-50 text-indigo-900"
                      : "border-gray-200 bg-white text-gray-800 hover:border-indigo-300"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
            {error ? (
              <p className="mt-2 text-xs text-amber-700" role="alert">
                {error}
              </p>
            ) : null}
          </section>
        ) : (
          <>
            <section aria-labelledby="wwyd-reveal" data-testid="wwyd-reveal">
              <h3 id="wwyd-reveal" className="text-xs font-semibold uppercase tracking-wide text-gray-600">
                Choices compared
              </h3>
              <dl className="mt-2 grid gap-2 text-sm">
                <div className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2">
                  <dt className="font-semibold text-indigo-900">Your pick</dt>
                  <dd>{responderOption?.label ?? "—"}</dd>
                </div>
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2">
                  <dt className="font-semibold text-amber-900">Original player</dt>
                  <dd>{originalOption?.label ?? challenge.originalChoiceLabel}</dd>
                </div>
              </dl>
              {challenge.comparison.divergenceNote ? (
                <p className="mt-2 text-sm text-gray-700">{challenge.comparison.divergenceNote}</p>
              ) : null}
            </section>

            <section aria-labelledby="wwyd-outcome">
              <h3 id="wwyd-outcome" className="text-xs font-semibold uppercase tracking-wide text-gray-600">
                Recorded outcome (path taken)
              </h3>
              <p className="mt-1 text-sm text-gray-800">{challenge.comparison.originalPathSummary}</p>
              {challenge.comparison.stateTransition ? (
                <ul className="mt-2 flex flex-wrap gap-2 text-xs">
                  {challenge.comparison.stateTransition.money ? (
                    <li className="rounded-full bg-gray-100 px-2 py-0.5">
                      Cash ${challenge.comparison.stateTransition.money.before} → $
                      {challenge.comparison.stateTransition.money.after}
                    </li>
                  ) : null}
                  {challenge.comparison.stateTransition.debt ? (
                    <li className="rounded-full bg-gray-100 px-2 py-0.5">
                      Debt ${challenge.comparison.stateTransition.debt.before} → $
                      {challenge.comparison.stateTransition.debt.after}
                    </li>
                  ) : null}
                  {challenge.comparison.stateTransition.score ? (
                    <li className="rounded-full bg-gray-100 px-2 py-0.5">
                      Score {challenge.comparison.stateTransition.score.before} →{" "}
                      {challenge.comparison.stateTransition.score.after}
                    </li>
                  ) : null}
                </ul>
              ) : null}
              {challenge.comparison.reasoningLines.length > 0 ? (
                <ul className="mt-2 grid gap-1 text-sm text-gray-700 list-disc pl-5">
                  {challenge.comparison.reasoningLines.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              ) : null}
              <p className="mt-2 text-xs text-gray-500">{challenge.comparison.alternatePathsNote}</p>
            </section>
          </>
        )}
      </div>
    </GameModal>
  );
}
