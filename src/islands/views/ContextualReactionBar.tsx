/**
 * Accessible contextual reaction bar — one reaction per user, fixed vocabulary order.
 * No popularity ranking, no reactor names, no comments.
 */

import { useCallback, useEffect, useMemo, useState } from "react";

import { useAuth } from "@/hooks/use-auth";
import { contextualReactionsEnabled } from "@/islands/featureFlags";
import type { ReactionTargetRef, ReactionView } from "@/social/reactions";
import {
  buildReactionView,
  removeContextualReaction,
  resolveReactorIdentitySync,
  setContextualReaction,
  trackReactionViewed,
} from "@/social/reactions";

type Props = {
  target: ReactionTargetRef;
  /** When false, bar is hidden (e.g. spoiler-safe teaser state). */
  visible?: boolean;
  className?: string;
};

export function ContextualReactionBar({
  target,
  visible = true,
  className = "",
}: Props) {
  const { isAuthenticated, githubUser } = useAuth();
  const enabled = contextualReactionsEnabled();

  const viewer = useMemo(
    () => ({
      reactorId: isAuthenticated
        ? githubUser?.id
          ? `gh_${githubUser.id}`
          : resolveReactorIdentitySync(githubUser?.login)?.reactorId ?? null
        : null,
      ownerId: target.ownerId ?? null,
    }),
    [githubUser?.id, githubUser?.login, isAuthenticated, target.ownerId],
  );

  const [view, setView] = useState<ReactionView>(() => buildReactionView(target, viewer));
  const [busyId, setBusyId] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    setView(buildReactionView(target, viewer));
  }, [target, viewer]);

  useEffect(() => {
    if (!enabled || !visible) return;
    void trackReactionViewed(target);
  }, [enabled, target, visible]);

  const handleSelect = useCallback(
    async (reactionId: string) => {
      if (!view.canReact) {
        setStatus(view.reason ?? "Sign in to react.");
        return;
      }

      setBusyId(reactionId);
      setStatus(null);

      const result =
        view.myReactionId === reactionId
          ? removeContextualReaction(target, viewer)
          : setContextualReaction(target, reactionId, viewer);

      setBusyId(null);
      if (result.ok) {
        setView(result.view);
        setStatus(null);
      } else {
        setStatus(result.message);
      }
    },
    [target, view.canReact, view.myReactionId, view.reason, viewer],
  );

  if (!enabled || !visible) return null;

  const groupLabel =
    target.kind === "run_story"
      ? "React to this run story"
      : "React to this decision";

  return (
    <section
      className={`rounded-xl border border-gray-200 bg-gray-50/80 p-3 space-y-2 ${className}`}
      data-testid="contextual-reaction-bar"
      aria-label={groupLabel}
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-600">
          Contextual reactions
        </h3>
        {!view.canReact && view.reason ? (
          <p className="text-xs text-gray-500">{view.reason}</p>
        ) : null}
      </div>

      <div
        role="radiogroup"
        aria-label={groupLabel}
        className="flex flex-wrap gap-2"
      >
        {view.vocabulary.map((def) => {
          const aggregate = view.aggregates.find((a) => a.reactionId === def.id);
          const count = view.canViewCounts ? aggregate?.count ?? 0 : 0;
          const selected = view.myReactionId === def.id;
          const pressed = selected;
          const label = def.label;
          const countLabel = count > 0 ? `, ${count} ${count === 1 ? "person" : "people"}` : "";

          return (
            <button
              key={def.id}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-pressed={pressed}
              aria-label={`${label}${countLabel}`}
              title={def.description}
              disabled={!view.canReact || busyId !== null}
              data-testid={`reaction-${def.id}`}
              onClick={() => void handleSelect(def.id)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 disabled:opacity-50 ${
                selected
                  ? "border-indigo-500 bg-indigo-100 text-indigo-900"
                  : "border-gray-200 bg-white text-gray-700 hover:border-indigo-300"
              }`}
            >
              {def.icon ? (
                <span aria-hidden="true" className="text-[10px]">
                  {def.icon}
                </span>
              ) : null}
              <span>{def.shortLabel ?? def.label}</span>
              {view.canViewCounts && count > 0 ? (
                <span
                  className="rounded-full bg-gray-100 px-1.5 py-0.5 text-[10px] font-semibold text-gray-600"
                  aria-hidden="true"
                >
                  {count}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {status ? (
        <p className="text-xs text-amber-700" role="status">
          {status}
        </p>
      ) : view.myReactionId ? (
        <p className="text-xs text-gray-500">
          Tap your reaction again to remove it. Counts stay in vocabulary order — not ranked by popularity.
        </p>
      ) : null}
    </section>
  );
}
