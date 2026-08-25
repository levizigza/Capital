import { useEffect, useMemo, useRef, useState } from "react";

import { GameButton, GamePanel, GameTabs } from "@/game-ui";
import { useInputAction } from "@/input";
import {
  DISCOVERY_COLLECTIONS,
  explainRanking,
  getDiscoveryCollection,
  getDiscoverySurface,
  recordCommonsEngagement,
  type DiscoveryCollectionId,
  type RankedScenarioItem,
} from "@/commons";

export type CapitalCommonsViewProps = {
  playerId: string;
  onClose: () => void;
  onOpenScenario?: (versionId: string, creationId: string) => void;
};

export function CapitalCommonsView({ playerId, onClose, onOpenScenario }: CapitalCommonsViewProps) {
  const [activeCollection, setActiveCollection] = useState<DiscoveryCollectionId>("new");
  const surface = useMemo(() => getDiscoverySurface(), []);
  const active = useMemo(
    () => getDiscoveryCollection(activeCollection),
    [activeCollection],
  );

  useInputAction("cancel", onClose);

  const tabs = DISCOVERY_COLLECTIONS.map((c) => ({
    id: c.id,
    label: c.title,
    icon: c.icon,
  }));

  const handleImpression = (item: RankedScenarioItem) => {
    recordCommonsEngagement({
      event: "impression",
      versionId: item.versionId,
      creationId: item.creationId,
      playerId,
      collectionId: activeCollection,
    });
  };

  const handleOpen = (item: RankedScenarioItem) => {
    recordCommonsEngagement({
      event: "open",
      versionId: item.versionId,
      creationId: item.creationId,
      playerId,
      collectionId: activeCollection,
    });
    onOpenScenario?.(item.versionId, item.creationId);
  };

  return (
    <div className="min-h-dvh bg-slate-950 text-slate-100 p-4" data-testid="capital-commons">
      <div className="mx-auto max-w-6xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-black flex items-center gap-2">
              🏛️ Capital Commons
              <span className="text-xs font-normal px-2 py-0.5 rounded bg-indigo-700">prototype</span>
            </h1>
            <p className="text-sm text-slate-400">
              Transparent discovery — modular collections, configurable ranking, no black-box hype.
            </p>
          </div>
          <GameButton variant="outline" size="sm" onClick={onClose}>
            Back to Hub
          </GameButton>
        </div>

        <GameTabs
          tabs={tabs}
          activeId={activeCollection}
          onChange={(id) => setActiveCollection(id as DiscoveryCollectionId)}
        />

        <GamePanel title={`${active.collection.icon} ${active.collection.title}`}>
          <p className="text-sm text-slate-400 mb-1">{active.collection.tagline}</p>
          <p className="text-xs text-indigo-300 mb-4 font-mono">
            Ranking mix: {active.rankingSummary}
          </p>

          {active.items.length === 0 ? (
            <p className="text-sm text-slate-500">
              No public scenarios yet — publish from Scenario Builder to populate the Commons.
            </p>
          ) : (
            <div className="space-y-3">
              {active.items.map((item) => (
                <CommonsScenarioCard
                  key={item.versionId}
                  item={item}
                  onImpression={() => handleImpression(item)}
                  onOpen={() => handleOpen(item)}
                />
              ))}
            </div>
          )}
        </GamePanel>

        <GamePanel title="All collections preview">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            {surface.map((col) => (
              <div key={col.collection.id} className="rounded border border-slate-800 p-2">
                <div className="font-bold">
                  {col.collection.icon} {col.collection.title}
                </div>
                <div className="text-slate-500 font-mono mt-1">{col.rankingSummary}</div>
                <div className="text-slate-400 mt-1">{col.items.length} scenario(s)</div>
              </div>
            ))}
          </div>
        </GamePanel>
      </div>
    </div>
  );
}

function CommonsScenarioCard({
  item,
  onImpression,
  onOpen,
}: {
  item: RankedScenarioItem;
  onImpression: () => void;
  onOpen: () => void;
}) {
  const impressedRef = useRef(false);

  useEffect(() => {
    if (impressedRef.current) return;
    impressedRef.current = true;
    onImpression();
  }, [item.versionId, onImpression]);

  return (
    <div className="rounded-lg border border-slate-700 p-3 hover:border-indigo-500/50 transition">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="font-bold text-lg">
            {item.icon} {item.title}
          </div>
          <div className="text-xs text-slate-400 font-mono">{item.versionId}</div>
          <p className="text-xs text-slate-500 mt-1">{item.changeSummary}</p>
        </div>
        <GameButton size="sm" variant="secondary" data-testid={`commons-open-${item.versionId}`} onClick={onOpen}>
          Open
        </GameButton>
      </div>
      <details className="mt-2 text-[10px] text-slate-500">
        <summary className="cursor-pointer text-indigo-300">Why ranked here</summary>
        <p className="mt-1">{explainRanking(item)}</p>
      </details>
    </div>
  );
}
