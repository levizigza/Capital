import type { RemixLineage } from "./types";

/** Player-facing attribution line required on every remix. */
export function formatRemixAttribution(lineage: Pick<
  RemixLineage,
  "originalScenarioTitle" | "originalCreatorName"
>): string {
  return `Remixed from ${lineage.originalScenarioTitle} by ${lineage.originalCreatorName}.`;
}

export function formatRemixAttributionWithDepth(
  lineage: RemixLineage,
): string {
  const base = formatRemixAttribution(lineage);
  if (lineage.remixDepth <= 0) return base;
  return `${base} Remix depth ${lineage.remixDepth}.`;
}
