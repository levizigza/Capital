# Capital Commons

Transparent discovery surface for community scenarios — **no black-box engagement-maximizing recommendations**.

## Design principles

| Principle | How it shows up |
|-----------|-----------------|
| **Modular collections** | Ten named shelves — each with a documented purpose |
| **Transparent ranking** | Every item shows weighted strategy contributions |
| **No popularity alone** | Raw weekly momentum cannot exceed 60% or be the sole signal |
| **Configurable strategies** | Pluggable `RankingStrategy` registry — swap weights, not opaque ML |
| **Honest telemetry** | Impression → open → play → replay/remix/save/share/reaction |

## Enable

```bash
VITE_CAPITAL_COMMONS=1
VITE_SCENARIO_BUILDER=1   # publishes feed the Commons catalog
```

Kill switch: `VITE_KILL_CAPITAL_COMMONS=1` or `setKillSwitch('capitalCommons', true)`.

## Discovery collections

| Collection | Primary signals |
|------------|-----------------|
| **New** | Recency + completion quality |
| **Staff Picks** | Staff curated + completion quality |
| **Friends Played** | Friend activity + recency |
| **Most Remixed** | Remix depth + completion quality |
| **Hidden Gems** | Under-seen + high completion (single composite strategy) |
| **Educational Picks** | Educational fit + completion quality |
| **Weird Experiments** | Weirdness + discussion signal |
| **Great Discussions** | Shares/reactions + completion quality |
| **Popular This Week** | Weekly momentum (≤40%) + completion + recency |
| **Recently Updated** | Latest lineage version + recency |

## Ranking interface

```ts
type RankingStrategy = {
  id: string;
  label: string;
  description: string;
  isRawPopularity: boolean;
  score: (signals, version, ctx) => { normalized: number; detail: string };
};
```

Collections declare a **strategy mix**:

```ts
strategies: [
  { strategyId: "weekly_velocity", weight: 0.4 },
  { strategyId: "completion_quality", weight: 0.35 },
  { strategyId: "recency", weight: 0.25 },
]
```

`validateStrategyMix()` rejects:

- Popularity as the only active strategy
- Popularity with no non-popularity blend
- Popularity weight **> 60%**

## Engagement telemetry

Events (local store `capital_commons_telemetry_v1`, analytics `commons_*`):

`impression` · `open` · `play_start` · `play_complete` · `replay` · `remix` · `save` · `share` · `reaction`

Signals aggregate into `ScenarioEngagementSignals` for ranking — completion rate, weekly play starts, remix lineage, etc.

## Module layout

```
src/commons/
  types.ts           — collections, events, signals
  collections.ts     — ten collection configs
  ranking/
    types.ts         — RankingStrategy, compositeScore, validateStrategyMix
    strategies.ts    — named strategies (recency, staff_curated, …)
    engine.ts        — rankCollection, explainRanking
  signals.ts         — telemetry → engagement signals
  telemetry.ts       — trackCommonsEvent + analytics bridge
  configStore.ts     — staff picks, friends played (local prototype)
  service.ts         — getDiscoverySurface, recordCommonsEngagement
  flags.ts           — VITE_CAPITAL_COMMONS + kill switch
```

UI: `src/islands/commons/CapitalCommonsView.tsx` — Harbor signpost **Commons** when enabled.

## What this is not

- No collaborative filtering or hidden engagement loops
- No automatic publishing — scenarios still pass Scenario Builder gates first
- No fake multiplayer — Friends Played uses configurable local lists for now
- No unrestricted DMs, global chat, or voice — see [../trust-safety/THREAT_MODEL.md](../trust-safety/THREAT_MODEL.md)

## Trust & safety

Public Commons shelves must only surface **`moderationStatus: approved`** content that passed **human content review** — not self-serve approval. Until review ships, treat Commons as a **prototype** with honest labeling.

## Future hooks

- Remote config for staff picks / strategy weights
- Server-backed friend activity (still explicit, not opaque)
- Play-from-Commons flow pinning `versionId` via provenance play records
