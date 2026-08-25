import { GameButton } from "@/game-ui";
import type { DecisionArtifact } from "./types";
import type { AlternateComparison } from "./types";
import { getTakeDefinition } from "./takeDefinitions";

type Props = {
  artifact: DecisionArtifact;
  witnessName: string;
  comparison: AlternateComparison | null;
  onPickAlternate: (choiceId: string) => void;
  onPostChallenge?: () => void;
  onDone: () => void;
};

export function AlternateTimelinePanel({
  artifact,
  witnessName,
  comparison,
  onPickAlternate,
  onPostChallenge,
  onDone,
}: Props) {
  const def = getTakeDefinition(artifact.takeKey);

  if (comparison) {
    return (
      <div
        className="mt-3 rounded-xl border border-amber-200/30 bg-black/40 px-3 py-3 text-left"
        data-testid="community-alternate-compare"
      >
        <p className="text-[11px] font-bold uppercase tracking-wide text-amber-100/90">
          Alternate timeline
        </p>
        <p className="mt-2 text-sm font-semibold text-white">{comparison.headline}</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <div className="rounded-lg border border-white/15 bg-white/5 px-2 py-2">
            <p className="text-[10px] font-bold uppercase text-amber-100/80">Your life</p>
            <p className="text-xs font-semibold text-white">{comparison.chosen.label}</p>
            <p className="mt-1 text-[11px] text-white/70">{comparison.chosen.footprint}</p>
          </div>
          <div className="rounded-lg border border-emerald-300/30 bg-emerald-950/30 px-2 py-2">
            <p className="text-[10px] font-bold uppercase text-emerald-100/80">
              {witnessName || "They"} would pick
            </p>
            <p className="text-xs font-semibold text-white">{comparison.alternate.label}</p>
            <p className="mt-1 text-[11px] text-white/70">{comparison.alternate.footprint}</p>
          </div>
        </div>
        <p className="mt-2 text-[11px] text-amber-50/85">{comparison.detail}</p>
        <div className="mt-3 flex flex-col gap-2">
          {onPostChallenge ? (
            <GameButton
              variant="outline"
              className="w-full border-white/30 bg-white/10 text-white"
              data-testid="community-post-challenge"
              onClick={onPostChallenge}
            >
              Post as household challenge
            </GameButton>
          ) : null}
          <GameButton variant="primary" className="w-full" onClick={onDone}>
            Done — back to Harbor
          </GameButton>
        </div>
      </div>
    );
  }

  return (
    <div
      className="mt-3 rounded-xl border border-amber-200/30 bg-black/40 px-3 py-3 text-left"
      data-testid="community-alternate-pick"
    >
      <p className="text-[11px] font-bold uppercase tracking-wide text-amber-100/90">
        {def.socialPrompt}
      </p>
      <p className="mt-2 text-xs text-white/80">
        You chose: <strong className="text-white">{artifact.chosenLabel}</strong> ·{" "}
        {artifact.chosenFootprint}
      </p>
      <p className="mt-2 text-[11px] text-amber-50/90">
        Hand the device — what would {witnessName.trim() || "they"} have picked?
      </p>
      <div className="mt-2 flex flex-col gap-2">
        {artifact.alternatives.map((opt) => (
          <GameButton
            key={opt.id}
            variant="outline"
            className="w-full border-white/30 bg-white/10 text-left text-white h-auto py-2"
            data-testid={`community-alternate-${opt.id}`}
            onClick={() => onPickAlternate(opt.id)}
          >
            <span className="font-bold">{opt.label}</span>
            <span className="block text-[11px] font-normal text-white/70">{opt.footprint}</span>
          </GameButton>
        ))}
        <GameButton variant="ghost" className="w-full text-white/70" onClick={onDone}>
          Skip — just share the moment
        </GameButton>
      </div>
    </div>
  );
}
