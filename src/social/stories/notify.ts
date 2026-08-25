import type { RunStoryCard } from "./types";

type Listener = (card: RunStoryCard) => void;

let listener: Listener | null = null;

export function onRunStoryGenerated(fn: Listener): () => void {
  listener = fn;
  return () => {
    if (listener === fn) listener = null;
  };
}

export function emitRunStoryGenerated(card: RunStoryCard): void {
  listener?.(card);
}
