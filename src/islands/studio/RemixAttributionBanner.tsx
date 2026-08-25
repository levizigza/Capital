import type { RemixLineage } from "@/social/remix";
import { formatRemixAttributionWithDepth } from "@/social/remix";

type Props = {
  lineage?: RemixLineage | null;
  className?: string;
};

/** Required attribution for remixed scenarios. */
export function RemixAttributionBanner({ lineage, className = "" }: Props) {
  if (!lineage) return null;

  if (lineage.creatorTier === "modify" && lineage.remixDepth === 0) {
    return (
      <p className={`text-xs text-violet-300 ${className}`} data-testid="remix-attribution">
        Modified scenario · v{lineage.version}
      </p>
    );
  }

  return (
    <p
      className={`rounded-lg border border-amber-500/40 bg-amber-950/40 px-3 py-2 text-sm text-amber-100 ${className}`}
      data-testid="remix-attribution"
    >
      {formatRemixAttributionWithDepth(lineage)}
    </p>
  );
}
