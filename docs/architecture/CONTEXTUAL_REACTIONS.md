# Contextual Reactions

Capital's first asynchronous social interaction — **contextual reactions** on shared **Run Story Cards** and **Decisions**. No comments, DMs, global chat, or voice.

## Scope

| In scope | Out of scope |
|----------|--------------|
| One reaction per authenticated user per target | Free-form comments |
| Change or remove your reaction | Private messaging |
| Aggregate counts (vocabulary order) | Global chat / voice |
| Privacy-aware visibility | Popularity ranking / leaderboards |
| Abuse-resistant rate limits | Fake multiplayer backend |
| Event telemetry | Social feed |

## Targets

| Kind | `targetId` | When visible |
|------|------------|--------------|
| `run_story` | Run Story Card `id` | After spoiler-safe reveal; `unlisted` when shared |
| `decision` | Stable `de_{timelineId}_{entryTs}` | Decision replay modal |

## Vocabulary (domain data)

Configured in `src/social/reactions/vocabulary.ts` — not UI strings. Initial set:

Smart Move · Too Risky · Long-Term Play · I Would Negotiate · People Over Profit · Great Recovery · I Tried This · What If? · Teach Me · Unexpected

Retire entries with `active: false`; historical counts remain addressable.

## Identity

- **GitHub auth** (Spark): `gh_{userId}`
- **Device fallback**: local Social Object creator id via `ensureDeviceCreator`

Reactions require a resolved `reactorId`.

## Privacy

Aligned with `SocialVisibility`:

- **private** — owner may react; counts visible to owner only
- **unlisted / public** — authenticated viewers may react; counts visible; **no reactor names** in UI
- **circle** — circle members may react (local-first: `inCircle` flag when wired)

Counts render in **fixed vocabulary order**, never sorted by count.

## Rate limits

| Limit | Default |
|-------|---------|
| Global actions | 12 / 60s per device store |
| Per-target changes | 8 / hour per user per target |

Stored in `capital_contextual_reactions_v1` sliding window.

## Telemetry

| Event | When |
|-------|------|
| `reaction_set` | User sets or changes reaction |
| `reaction_removed` | User removes reaction |
| `reaction_viewed` | Reaction bar shown |

Payload includes `targetKind`, `targetId`, `runId`, `decisionId`, `visibility`, `reactionId`, `telemetryTag`.

## Feature flag

Entire system gated:

```bash
VITE_CONTEXTUAL_REACTIONS=1   # enable
VITE_KILL_REACTIONS=1         # SRE kill switch (contextualReactions)
```

Helper: `contextualReactionsEnabled()` in `src/social/reactions/flags.ts`.

## UI

`ContextualReactionBar` — accessible `radiogroup`, tap to select, tap again to remove. Wired into:

- `RunStoryCardOverlay` (after reveal)
- `ReplayModal` (per decision entry)

## Storage

- Key: `capital_contextual_reactions_v1`
- Registered in `src/security/storageRegistry.ts`
- Local-first until RemoteUserDb sync ships

## Module map

```
src/social/reactions/
  vocabulary.ts   # configurable catalog
  types.ts        # domain types
  schema.ts       # zod validation
  store.ts        # localStorage
  visibility.ts   # privacy rules
  rateLimit.ts    # abuse resistance
  identity.ts     # reactor resolution
  service.ts      # set / remove / view
  telemetry.ts    # analytics
  flags.ts        # feature gate
```

## Tests

```bash
npm test -- src/social/reactions/reactions.test.ts
```

## Future (not Phase 1)

- Sync reactions via `UserDatabase` adapter
- Circle membership from Family Room
- Remote vocabulary fetch (still no free-form text)
