/**
 * Default social object after scar spectacle — Plinth freeze-frame.
 * Phase 0 community seed: decision artifact → witness → alternate timeline.
 */

import { useEffect, useState } from "react";
import { GameButton } from "@/game-ui";
import { playCapitalSfx, playOrganSfx } from "../audio/capitalSfx";
import type { MoneyOrganId } from "../moneyOrgans";
import { capitalOrganEyebrow } from "../titleVoice";
import {
  coldOrganKidSentence,
  coldRetellLine,
  nextPaintingAfterScar,
  organVerbChip,
  type HarborScar,
} from "../worldMemory";
import { triggerJuice } from "@/juice";
import { useOverlayEscape } from "./useOverlayEscape";
import type { FamilyWitnessReaction } from "../familyRoom";
import { WITNESS_REACTION_LABEL } from "../familyRoom";
import type { AlternateComparison, DecisionArtifact } from "../community/types";
import { AlternateTimelinePanel } from "../community/AlternateTimelinePanel";
import { compareAlternatePath } from "../community/artifacts";
import { getTakeDefinition } from "../community/takeDefinitions";

type WitnessPayload = {
  witnessName: string;
  reaction: FamilyWitnessReaction;
};

type Props = {
  scarLabel: string;
  chapter?: string | null;
  organId?: MoneyOrganId | null;
  scarMeta?: Pick<HarborScar, "id" | "islandId"> | null;
  previewUrl: string | null;
  /** Structured decision for “What would you have done?” */
  artifact?: DecisionArtifact | null;
  onShare: () => void;
  onKeepWalking: () => void;
  onWitness?: (opts: WitnessPayload) => void;
  onAlternatePick?: (opts: WitnessPayload & { alternateChoiceId: string }) => void;
  onPostTakeChallenge?: (opts: { alternateLabel: string }) => void;
  onOpened?: () => void;
  highContrast?: boolean;
};

type CommunityPhase = "share" | "witness" | "alternate" | "compare";

export function HarborFeltShareOverlay({
  scarLabel,
  chapter,
  organId = "memory",
  scarMeta = null,
  previewUrl,
  artifact = null,
  onShare,
  onKeepWalking,
  onWitness,
  onAlternatePick,
  onPostTakeChallenge,
  onOpened,
  highContrast = false,
}: Props) {
  const organ = organId ?? "memory";
  const [phase, setPhase] = useState<CommunityPhase>("share");
  const [witnessName, setWitnessName] = useState("");
  const [witnessReaction, setWitnessReaction] = useState<FamilyWitnessReaction | null>(null);
  const [comparison, setComparison] = useState<AlternateComparison | null>(null);
  const retell = coldRetellLine({
    id: scarMeta?.id ?? "",
    islandId: scarMeta?.islandId ?? "",
    label: scarLabel,
  });
  const nextPainting = scarMeta ? nextPaintingAfterScar(scarMeta) : null;
  const socialPrompt = artifact ? getTakeDefinition(artifact.takeKey).socialPrompt : null;

  useOverlayEscape(onKeepWalking);

  useEffect(() => {
    triggerJuice("complete", { burst: true });
    playCapitalSfx("harbor_felt");
    playOrganSfx(organ);
    playCapitalSfx("plinth_hum");
    onOpened?.();
  }, [organ, onOpened]);

  const handleWitnessStamp = (reaction: FamilyWitnessReaction) => {
    const payload: WitnessPayload = {
      witnessName: witnessName.trim() || "Someone nearby",
      reaction,
    };
    onWitness?.(payload);
    setWitnessReaction(reaction);
    if (artifact && onAlternatePick) {
      setPhase("alternate");
    }
  };

  const handleAlternatePick = (alternateChoiceId: string) => {
    if (!artifact || !onAlternatePick) return;
    const payload: WitnessPayload = {
      witnessName: witnessName.trim() || "Someone nearby",
      reaction: witnessReaction ?? "curious",
    };
    onAlternatePick({ ...payload, alternateChoiceId });
    setComparison(compareAlternatePath(artifact, alternateChoiceId));
    setPhase("compare");
  };

  return (
    <div
      className="pointer-events-auto absolute inset-0 z-[120] flex flex-col"
      role="dialog"
      aria-label="Harbor felt that share card"
      data-testid="harbor-felt-share"
      data-share-presentation="plinth-freeze"
      data-plinth-aperture="live"
      data-nav-escape="window"
      onClick={(e) => {
        if (e.target === e.currentTarget && phase === "share") onKeepWalking();
      }}
      style={{
        background:
          "radial-gradient(ellipse 58% 48% at 62% 34%, transparent 0%, transparent 46%, rgba(15,23,42,0.18) 70%, rgba(15,23,42,0.62) 100%)",
      }}
    >
      <div
        className="pointer-events-none relative min-h-[22vh] flex-1"
        aria-hidden
        data-testid="harbor-felt-plinth-aperture"
      />

      <div className="pointer-events-none relative z-[1] flex shrink-0 justify-center px-3 pb-1 pt-0">
        {previewUrl ? (
          <img
            src={previewUrl}
            alt="Harbor felt that — Memory Plinth freeze"
            className="max-h-[min(28vh,240px)] w-auto max-w-[min(88vw,400px)] object-contain drop-shadow-[0_12px_40px_rgba(15,23,42,0.55)]"
            data-testid="harbor-felt-preview"
          />
        ) : (
          <div
            className="flex h-28 w-48 items-center justify-center text-center text-xs text-white/55"
            data-testid="harbor-felt-preview-loading"
          >
            Freezing the Plinth…
          </div>
        )}
      </div>

      <div className="relative z-10 mx-auto w-full max-w-lg shrink-0 px-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-2 text-center max-h-[min(72vh,640px)] overflow-y-auto">
        <div
          className={`rounded-2xl px-4 py-3.5 shadow-[0_12px_40px_rgba(0,0,0,0.55)] backdrop-blur-md ${
            highContrast
              ? "border-2 border-white bg-[#020617] text-white"
              : "border border-amber-100/35 bg-[#0b1220]/92"
          }`}
          data-testid="harbor-felt-lower-third"
          data-high-contrast={highContrast ? "1" : "0"}
        >
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-amber-100">
            {capitalOrganEyebrow(organId)} · Harbor felt that
          </p>
          <h2 className="cap-display mt-1.5 text-xl text-[#fffdf6] sm:text-2xl">
            Money left footprints
          </h2>
          {socialPrompt && phase === "share" ? (
            <p
              className="mt-2 text-sm font-semibold leading-snug text-amber-50"
              data-testid="community-social-prompt"
            >
              {socialPrompt}
            </p>
          ) : null}
          <p
            className="mt-1.5 text-sm font-semibold leading-snug text-[#fffdf6]"
            data-testid="harbor-felt-retell"
          >
            {retell}
            {chapter ? ` (${chapter})` : ""}
          </p>
          {artifact && phase === "share" ? (
            <p className="mt-1 text-xs text-amber-100/90" data-testid="community-chosen-path">
              You chose: {artifact.chosenLabel} · {artifact.chosenFootprint}
            </p>
          ) : null}
          <p
            className="mt-1 text-[12px] font-bold leading-snug text-amber-50/95"
            data-testid="harbor-felt-kid-sentence"
          >
            {coldOrganKidSentence(organ)}
          </p>
          {nextPainting ? (
            <p className="mt-1.5 text-[12px] font-bold tracking-wide text-amber-100" data-testid="harbor-felt-newly-true">
              Newly true: {organVerbChip(organ)} on the Plinth · {nextPainting} open on the Carpet
            </p>
          ) : (
            <p className="mt-1.5 text-[12px] font-bold tracking-wide text-amber-100" data-testid="harbor-felt-newly-true">
              Newly true: {organVerbChip(organ)} on the Plinth
            </p>
          )}

          {phase === "alternate" || phase === "compare" ? (
            artifact ? (
              <AlternateTimelinePanel
                artifact={artifact}
                witnessName={witnessName}
                comparison={comparison}
                onPickAlternate={handleAlternatePick}
                onPostChallenge={
                  comparison && onPostTakeChallenge
                    ? () => onPostTakeChallenge({ alternateLabel: comparison.alternate.label })
                    : undefined
                }
                onDone={onKeepWalking}
              />
            ) : null
          ) : phase === "witness" && onWitness ? (
            <div className="mt-3 text-left" data-testid="harbor-felt-witness">
              <div className="rounded-xl border border-white/20 bg-black/35 px-3 py-2">
                <p className="text-[11px] font-bold uppercase tracking-wide text-amber-100/90">
                  Hand the device — their judgment is the play
                </p>
                <input
                  className="mt-2 w-full rounded border border-white/20 bg-white/10 px-2 py-1 text-sm text-white placeholder:text-white/40"
                  placeholder="Their name"
                  value={witnessName}
                  onChange={(e) => setWitnessName(e.target.value)}
                  data-testid="harbor-felt-witness-name"
                  maxLength={64}
                  autoFocus
                />
                <div className="mt-2 flex flex-wrap gap-2">
                  {(["cheer", "caution", "curious"] as const).map((r) => (
                    <GameButton
                      key={r}
                      variant="outline"
                      className="flex-1 border-white/30 bg-white/10 text-white"
                      data-testid={`harbor-felt-witness-${r}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleWitnessStamp(r);
                      }}
                    >
                      {WITNESS_REACTION_LABEL[r]}
                    </GameButton>
                  ))}
                </div>
                <GameButton
                  variant="ghost"
                  className="mt-1 w-full text-white/70"
                  onClick={(e) => {
                    e.stopPropagation();
                    setPhase("share");
                  }}
                >
                  Back
                </GameButton>
              </div>
            </div>
          ) : (
            <>
              <div className="mt-3 flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
                <GameButton
                  variant="primary"
                  className="w-full sm:min-w-[12rem] sm:flex-1"
                  data-testid="harbor-felt-download"
                  onClick={(e) => {
                    e.stopPropagation();
                    triggerJuice("accept", { target: e.currentTarget });
                    triggerJuice("reward", {
                      burst: true,
                      target: e.currentTarget,
                      x: typeof window !== "undefined" ? window.innerWidth * 0.5 : undefined,
                      y: typeof window !== "undefined" ? window.innerHeight * 0.72 : undefined,
                    });
                    onShare();
                  }}
                  autoFocus
                >
                  Share “Harbor felt that”
                </GameButton>
                {artifact && onWitness ? (
                  <GameButton
                    variant="outline"
                    className="w-full border-white/40 bg-white/15 text-white sm:min-w-[12rem] sm:flex-1"
                    data-testid="community-handoff"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPhase("witness");
                    }}
                  >
                    Hand off — what would you do?
                  </GameButton>
                ) : null}
                <GameButton
                  variant="outline"
                  className="w-full border-white/40 bg-white/15 text-white sm:min-w-[12rem] sm:flex-1"
                  data-testid="harbor-felt-keep-walking"
                  onClick={(e) => {
                    e.stopPropagation();
                    triggerJuice("accept", { target: e.currentTarget });
                    onKeepWalking();
                  }}
                >
                  Leave — find Piggy
                </GameButton>
              </div>

              {artifact && onWitness ? (
                <p className="mt-2 text-[11px] text-amber-100/80">
                  Or tap “Hand off” so someone nearby can react and try an alternate path.
                </p>
              ) : null}
            </>
          )}

          {phase === "share" ? (
            <p className="mt-2 text-[11px] font-semibold tracking-wide text-white/80">Esc · Leave</p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
