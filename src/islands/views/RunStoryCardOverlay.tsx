/**
 * Data-driven Run Story Card overlay — reads RunStoryCard only; no hardcoded story copy.
 */

import { useState } from "react";
import { GameButton } from "@/game-ui";
import { GameModal } from "@/game-ui/components/GameModal";
import type { RunStoryCard } from "@/social/stories";
import {
  markRunStoryOpened,
  markRunStoryShared,
  runStoryPlainText,
  shareRunStoryCard,
  trackStoryOpened,
  trackStoryShared,
} from "@/social/stories";
import { reactionTargetFromRunStory } from "@/social/reactions";
import { playCapitalSfx } from "../audio/capitalSfx";
import { ContextualReactionBar } from "./ContextualReactionBar";
import { useOverlayEscape } from "./useOverlayEscape";

type Props = {
  card: RunStoryCard;
  onClose: () => void;
};

export function RunStoryCardOverlay({ card, onClose }: Props) {
  const [revealed, setRevealed] = useState(Boolean(card.openedAt));
  const [sharing, setSharing] = useState(false);

  useOverlayEscape(onClose);

  const reveal = () => {
    if (revealed) return;
    setRevealed(true);
    markRunStoryOpened(card.id);
    void trackStoryOpened(card);
    playCapitalSfx("harbor_felt");
  };

  const share = async () => {
    if (!revealed) reveal();
    setSharing(true);
    try {
      const channel = await shareRunStoryCard({ ...card, openedAt: card.openedAt ?? new Date().toISOString() });
      markRunStoryShared(card.id);
      await trackStoryShared(card, channel === "shared" ? "native" : "download");
    } finally {
      setSharing(false);
    }
  };

  const copyText = () => {
    if (!revealed) reveal();
    void navigator.clipboard?.writeText(runStoryPlainText(card, true));
    void trackStoryShared(card, "copy");
  };

  return (
    <GameModal
      open
      onClose={onClose}
      title={revealed ? card.presentation.revealTitle : card.presentation.headline}
      maxWidth="lg"
      footer={
        <div className="flex flex-wrap gap-2 justify-end w-full">
          {!revealed ? (
            <GameButton onClick={reveal} data-testid="run-story-reveal">
              Read what happened
            </GameButton>
          ) : (
            <>
              <GameButton variant="secondary" onClick={copyText} data-testid="run-story-copy">
                Copy text
              </GameButton>
              <GameButton onClick={() => void share()} disabled={sharing} data-testid="run-story-share">
                {sharing ? "Sharing…" : "Share story"}
              </GameButton>
            </>
          )}
          <GameButton variant="ghost" onClick={onClose}>
            Close
          </GameButton>
        </div>
      }
    >
      <div className="space-y-4 text-left" data-testid="run-story-card">
        {!revealed ? (
          <p className="text-base text-muted-foreground">{card.presentation.teaser}</p>
        ) : (
          <>
            <p className="text-sm uppercase tracking-wide text-amber-700/90">{card.event}</p>
            <p className="text-sm text-gray-600">{card.context}</p>
            <dl className="grid gap-3 text-sm">
              <div>
                <dt className="font-semibold text-gray-800">Your decision</dt>
                <dd>{card.playerDecision}</dd>
              </div>
              <div>
                <dt className="font-semibold text-gray-800">Immediate consequence</dt>
                <dd>{card.immediateConsequence}</dd>
              </div>
              {card.longTermConsequence ? (
                <div>
                  <dt className="font-semibold text-gray-800">Long-term</dt>
                  <dd>{card.longTermConsequence}</dd>
                </div>
              ) : null}
              {card.affectedCharacters.length > 0 ? (
                <div>
                  <dt className="font-semibold text-gray-800">Affected</dt>
                  <dd>{card.affectedCharacters.map((c) => c.name).join(" · ")}</dd>
                </div>
              ) : null}
              {card.economicValues.length > 0 ? (
                <div>
                  <dt className="font-semibold text-gray-800">Economics</dt>
                  <dd className="flex flex-wrap gap-2 mt-1">
                    {card.economicValues.slice(0, 4).map((v) => (
                      <span
                        key={v.key}
                        className="rounded-full bg-gray-100 px-2 py-0.5 text-xs"
                      >
                        {v.label}: {v.value}
                        {v.unit ?? ""}
                      </span>
                    ))}
                  </dd>
                </div>
              ) : null}
            </dl>
            <p className="text-xs font-mono text-gray-400">
              run {card.runId.slice(0, 20)}… · decision {card.decisionId.slice(0, 20)}…
            </p>
            <ContextualReactionBar
              target={reactionTargetFromRunStory(card)}
              visible={revealed}
            />
          </>
        )}
      </div>
    </GameModal>
  );
}
