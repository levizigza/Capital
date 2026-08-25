# Community Seed Loop (Phase 0)

Capital's first community feature is **not chat**. It is **shareable decisions and alternate lives**:

> Look at the life my decisions created. What would you have done?

## Product sequence

**Now (Phase 0 — this module):**

```
Decision → Share → Reaction → Alternate Timeline → Challenge
```

**Later (only if Phase 0 proves value):**

```
→ Remix → Scenario Builder → Publishing → Commons → Creators → Communities
```

**Much later:** APIs, scripting, creator economy — not Roblox-first.

## Integration with iconic loop

Phase 0 extends the existing Harbor spine without replacing it:

| Stage | Existing | Phase 0 addition |
|-------|----------|------------------|
| Decision | Spine Takes, irreversible choices | `DecisionArtifact` links scar ↔ take |
| Memorable | Scar spectacle, plinth | unchanged |
| Share | Harbor felt PNG | Card shows chosen path + social prompt |
| Reaction | Family witness (optional) | Always saves locally; Family Room sync when active |
| Alternate | — | Handoff UI + side-by-side comparison |
| Challenge | Family challenges | `take_alternate` kind from share compare |

## Code

```
src/islands/community/
  types.ts
  takeDefinitions.ts      — Cove / Paycheck / Credit spine Takes
  artifacts.ts            — buildDecisionArtifact, compareAlternatePath
  store.ts                — capital_community_seed_v1
  telemetry.ts            — community_* analytics events
  AlternateTimelinePanel.tsx
  community.test.ts
```

Wired through:

- `HarborFeltShareOverlay.tsx` — handoff + alternate phases
- `HomeHubView.tsx` — artifact build, telemetry, Family Room bridge
- `weeklyShareCard.ts` — PNG includes chosen path + prompt
- `familyRoom.ts` — extended witness metadata, `take_alternate` challenge

## Telemetry

| Event | When |
|-------|------|
| `community_felt_share_opened` | Share overlay mounts after spectacle |
| `community_share_completed` | PNG shared or downloaded |
| `community_witness_stamped` | Enum reaction recorded |
| `community_alternate_started` | Second human picks alternate |
| `community_alternate_completed` | Comparison shown |
| `community_take_challenge_posted` | Household challenge from compare |

## Proof thresholds (playtest gate)

Phase 0 is **proven** when:

- \>25% of spectacle completions open share or handoff
- \>40% of handoffs produce reaction or alternate pick
- \>50% of alternate picks reach comparison
- Handoff cohort shows higher return than non-handoff

Until then: **do not** ship Commons browse, Circles, or remix shelves as primary community.

## Explicit non-goals

- Chat, DMs, voice, guilds
- Marketplace, creator payouts
- World editor / scripting
- Fake multiplayer backend

See also: [iconic-path.md](../iconic-path.md), [trust-safety/THREAT_MODEL.md](../trust-safety/THREAT_MODEL.md)
