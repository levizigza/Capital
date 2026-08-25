# Alternate Timeline — investigation & design

**Status:** Architecture specification — **not safe to ship in production today**  
**Related:** [CONSEQUENCE_ENGINE.md](./CONSEQUENCE_ENGINE.md) · [WWYD.md](../architecture/WWYD.md) · [DECISION_PREVIEW_ARCHITECTURE.md](../design/DECISION_PREVIEW_ARCHITECTURE.md)  
**Code (design schema only):** `src/simulation/alternateTimeline/`

---

## Executive summary

Capital **cannot today** safely fork a completed run from a past decision and re-simulate “what if I chose differently?” without mutating the original timeline. The honest posture is:

| Capability today | Safe? |
|------------------|-------|
| Narrative replay of what happened (`DecisionTimeline`) | Yes |
| Social “what would you pick?” (`WWYD`) — no simulated alt outcomes | Yes |
| Authored counterfactual **text** (consequence engine prototype, in-memory) | Yes, isolated |
| **Fork + continue simulation** from a checkpoint | **No** — blockers below |

This document defines the **Alternate Timeline** target system, lists **blockers** with evidence, and specifies the schema and phased path to make forking safe later — without hacking a fake branch on top of lossy replay data.

---

## User question

> From a past decision: “What if I chose differently?”  
> Fork the run from a defined simulation state **without mutating the original timeline.**

---

## Investigation: three simulation layers (not unified)

Capital runs three parallel layers. Only one is designed for honest branching; none is wired for fork-and-continue in production.

```
┌─────────────────────────────────────────────────────────────┐
│  Layer A — Island save (IslandSaveV1)                       │
│  Persisted: ledger, quests, economy phase, scars, flags     │
│  Mutated: every session action · no decision checkpoints    │
└─────────────────────────────────────────────────────────────┘
┌─────────────────────────────────────────────────────────────┐
│  Layer B — Minigame session (SessionState)                  │
│  Ephemeral React state · EventDeck draws · lost on refresh  │
│  Outcomes only → eventHistory (4 fields, cap 50)            │
└─────────────────────────────────────────────────────────────┘
┌─────────────────────────────────────────────────────────────┐
│  Layer C — Consequence engine (prototype)                   │
│  In-memory · authored alternatives + scheduled consequences │
│  Deterministic · NOT connected to IslandsApp or save        │
└─────────────────────────────────────────────────────────────┘
```

**Narrative replay** (`decision_timeline_v1`) sits beside these: rich `DecisionEntry` highlights, optional `stateBefore`/`stateAfter` HUD snapshots — but **cannot restore runnable state**.

---

## Reproducibility audit

### Deterministic (given same inputs)

| System | Location | Notes |
|--------|----------|-------|
| Effect application | `src/mechanics/engine.ts` | Immutable dispatch |
| Voyager ledger math | `src/islands/voyagerLedger.ts` | Pure functions |
| Event choice resolution | `src/content/events/engine.ts` | Given event + choice index |
| Consequence engine ticks | `src/simulation/consequence/engine.ts` | Given commit sequence |
| QA minigame runs | `src/qa/runMinigameTest.ts` | Explicit `seed` + `mulberry32` |

### Non-deterministic in production (fork-breaking)

| System | Location | Mechanism |
|--------|----------|-----------|
| EventDeck weighted draw | `content/events/engine.ts` | `weightedDraw(..., rng = Math.random)` default |
| Economy phase transition | `islands/economy.ts` | `rollPhaseTransition()` uses `Math.random()` |
| Harbor deal picks | `voyagerLedger.ts` | `pickRandomDeal()` |
| Party board dice | `partyBoard.ts` | Unseeded unless QA `setPartyBoardSeed` |
| Portfolio drift | `PortfolioDriftModule.ts` | Gaussian noise |
| WWYD option shuffle | `social/wwyd/generator.ts` | Presentation only |

**Seeded EventDeck exists** (`EventDeckModule` config `seed?: number`) but **production island JSON does not set it** — only QA harnesses do.

### What is persisted vs lossy

| Artifact | Key | Restores sim? |
|----------|-----|---------------|
| `IslandSaveV1` | `island_save_v1` | Macro progress only |
| `DecisionTimeline` | `decision_timeline_v1` | Narrative only (cap 20) |
| `SavedEvent` | in save `eventHistory` | Audit stub — no effects/state |
| `SessionState` | — | **Not persisted** |
| Consequence engine | — | **Not persisted** |
| RNG event log | — | **Does not exist** |

---

## Blockers (must resolve before safe fork)

These are **hard gates**. Do not fork in production until the relevant tier is cleared.

### B1 — No immutable run checkpoint

**Evidence:** `IslandSaveV1` is live mutable state (`save.ts`). `DecisionTimeline` is append-only narrative, not a frozen sim snapshot. There is no `RunCheckpoint` at decision index N.

**Impact:** Cannot define “simulation state at fork point” from stored data alone.

---

### B2 — Ephemeral minigame session

**Evidence:** `ModularMinigame.tsx` holds `SessionState` in React; `mechanics/engine.ts` documents immutable snapshots per dispatch but nothing persists mid-run.

**Impact:** Most “decisions” in modular minigames cannot be forked after the session ends — only the highlight reel remains.

---

### B3 — Unseeded production RNG

**Evidence:** `weightedDraw` defaults to `Math.random`; economy phase rolls idem.

**Impact:** Re-running from the same macro save produces **different event sequences**. A fork cannot approximate the original branch’s stochastic context.

---

### B4 — No RNG tape / cursor

**Evidence:** No module logs `(source, drawIndex, value)` during live play.

**Impact:** Even with a master seed, **cursor position is unknown** after the original run. Reproducibility requires either full tape replay or deterministic cursor tracking from run start.

---

### B5 — Alternatives lack effect vectors

**Evidence:** `ModularMinigame` records `chosenLabel` + `alternatives[]` labels and **chosen-path** `stateBefore`/`stateAfter` only. Untaken options have no stored effects.

**Impact:** Fork cannot replay an alternate choice through EventDeck without re-resolving from `eventId` + alt index — which requires intact session state and deck cursor (B2, B4).

---

### B6 — Split source of truth

**Evidence:** Spine Takes write `irreversibleChoices` / `harborScars` directly; consequence engine is disconnected (`CONSEQUENCE_ENGINE.md`).

**Impact:** Fork must choose which layer is authoritative or double-write — unsafe without an adapter.

---

### B7 — Synthetic timelines

**Evidence:** `chapterLoop.ts` builds static Cove/Paycheck replay timelines — not sim-derived.

**Impact:** These entries look forkable in UI but have **no underlying simulation** to branch.

---

### B8 — Version & content compatibility

**Evidence:** Save frozen at `version: "1"`; event definitions live in JSON packs with no fork-time hash.

**Impact:** Fork created today may not mean the same thing after content or balance changes.

---

### B9 — Stochastic modules beyond EventDeck

**Evidence:** Portfolio drift, party rivals, harbor deals — separate RNG call sites.

**Impact:** EventDeck seeding alone is insufficient for whole-run reproducibility.

---

### B10 — UI / product confusion risk

**Evidence:** WWYD already compares choices with explicit “paths not simulated” copy.

**Impact:** Alternate Timeline UI must not imply simulated alt outcomes until engine tier is met — otherwise disagreement becomes false certainty.

---

## Feasibility tiers (what “fork” can mean)

| Tier | Name | Requirements | Safe today? |
|------|------|--------------|-------------|
| **T0** | Narrative only | `DecisionTimeline` + authored copy | Yes (replay modal, WWYD) |
| **T1** | Authored branch | Consequence engine + `commitDecision` specs per spine Take | Prototype only (in-memory) |
| **T2** | Seeded replay | B3 + B4 + checkpoint at run start | QA harness only |
| **T3** | Mid-run fork | B1 + B2 + T2 + effect vectors for alts | **No** |
| **T4** | Full alternate timeline | T3 + persistence + UI + version gates | **No** |

Programmatic assessment: `assessForkFeasibility()` in `src/simulation/alternateTimeline/feasibility.ts`.

---

## Alternate Timeline — target design

### Principles

1. **Original run is immutable** — append-only `ImmutableRunRecord`; fork never writes back to parent.
2. **Fork is a first-class object** — own ID, parent link, fork decision, seed policy.
3. **Honest stochasticity** — label fork as `exact` | `seeded_approximate` | `authored_only` | `unsupported`.
4. **Versioned** — refuse fork when content/engine/save schema incompatible.
5. **UI never merges timelines** — clear Original vs Alternate chrome; no leaderboard blending.

---

### Core identifiers

| Field | Format | Purpose |
|-------|--------|---------|
| `forkId` | `af_{uuid}` | Alternate timeline identity |
| `parentRunId` | `ru_{uuid}` or `timeline.id` | Immutable parent reference |
| `forkDecisionId` | `de_{timelineId}_{entryTs}` | Decision moment (matches social/reactions) |
| `parentTimelineHash` | sha256 stable stringify | Detect parent mutation |

---

### Schema (design — `src/simulation/alternateTimeline/types.ts`)

```typescript
AlternateTimelineFork {
  forkId
  parentRunId
  forkDecisionId
  schemaVersion: 1

  versionCompatibility: {
    saveSchema: "1"
    simulationEngine: string      // e.g. "mechanics@2026.08"
    contentPackHash: string       // hash of event decks + island modules at fork
    minEngineVersion?: string
  }

  simulationSeed: number          // fork branch master seed (mulberry32)
  rngPolicy: "tape_replay" | "seeded_stream" | "authored_only"
  rngTapeCursor?: number          // index into parent tape at fork
  rngEventLog?: RngEvent[]        // copied parent tape + new tail after fork

  forkPoint: {
    simTick: number
    decisionIndex: number
    economicSnapshot: EconomicSnapshot
    characterSnapshot: CharacterSnapshot
    sessionSnapshot?: SessionSnapshot   // EventDeck state, module slices
  }

  divergentChoice: {
    optionId: string
    label: string
    chosenIndex: number
  }

  stochasticHandling: {
    mode: "exact" | "seeded_approximate" | "authored_only" | "unsupported"
    disclosure: string                  // player-facing honesty line
  }

  status: "draft" | "active" | "abandoned" | "archived"
  createdAt, openedAt?
}
```

### Snapshots

**EconomicSnapshot** — minimum slice to restore macro sim:

- `economyState` (`EconomyState` from `economy.ts`)
- `voyagerLedger` subset relevant at fork (holdings, salary, debt flags)
- `GameState` HUD fields: money, score, turn, debt counters, flags, counters
- `economyPhase` + `totalTurns` at fork

**CharacterSnapshot**:

- `CapitalCharacter` / voyager name, profile, skill stats at fork
- `learningProfileId`, relevant `conceptProgress` keys
- **Not** full cosmetic state unless needed for sim

**SessionSnapshot** (when fork inside minigame):

- `ScenarioDeckState` — decks, drawCount, history, activeEvent
- Per-module `ModuleState` blobs
- Resolved event IDs sequence (for tape validation)

---

### Fork algorithm (target — not implemented)

```
1. SELECT eligible decision D from ImmutableRunRecord R
2. VALIDATE assessForkFeasibility(R, D) → safeToFork
3. IF NOT safeToFork → show blockers + offer T0/T1 fallback (WWYD / authored text)
4. CLONE checkpoint C from R at D (deep copy, content-addressed)
5. CREATE fork F:
     forkId, parentRunId=R.runId, forkDecisionId=D.id
     parentTimelineHash = hash(R)
     simulationSeed = deriveSeed(R.seed, D.id, divergentChoice)
6. APPLY divergent choice to C (inject choice index ≠ original)
7. RUN sim forward from C with F.rngPolicy
8. PERSIST F to capital_alternate_timelines_v1 (never mutate R)
9. UI opens Alternate run with distinct chrome
```

**deriveSeed:** `mulberry32(hash(parentSeed, forkDecisionId, optionId))` — deterministic fork branch identity.

---

### Stochastic event handling

| Mode | When | Behavior |
|------|------|----------|
| **tape_replay** | Parent logged RNG tape | Replay parent draws until fork cursor; new seeded stream after |
| **seeded_stream** | All RNG from master seed + cursor | Resume `mulberry32(seed + cursor)` — requires B3+B4 |
| **authored_only** | Consequence engine owns branch | No EventDeck re-sim; schedule authored consequences only |
| **unsupported** | Blockers present | Refuse fork; route to WWYD |

**Player disclosure examples:**

- Exact: “This alternate path replays the same random events until your different choice.”
- Seeded approximate: “Random events after your choice use a new fair seed — outcomes may differ from a hypothetical replay.”
- Authored only: “Only story and ledger paths we authored for this choice are shown — not a full re-simulation.”
- Unsupported: “Capital cannot safely re-run this moment yet.”

---

### Version compatibility

At fork creation, store:

- `saveSchema` — must match reader
- `simulationEngine` — semver or date stamp of mechanics + event engine
- `contentPackHash` — hash of deck JSON + island module configs

**Refuse fork when:**

- Parent save migrated since run recorded
- `eventId` definition changed (choice count, effects)
- Engine below `minEngineVersion`
- `assessForkFeasibility` returns `unsupported`

---

### UI distinction (required)

| Element | Original timeline | Alternate timeline |
|---------|-------------------|---------------------|
| Badge | “What happened” | “What if” / “Alternate” |
| Color rail | Solid indigo | Dashed amber branch |
| Run ID display | `run …` | `fork … · from run …` |
| Outcome copy | Recorded path | “Simulated alternate” + stochastic mode label |
| Social | Reactions on original | Separate target IDs (`forkId`) |
| Prohibited | — | “You should have picked…” scoring |

Wire into: `ReplayModal`, future `AlternateTimelineOverlay`, social objects (`RunObject` + `parentRef`).

---

### Storage (future)

| Key | Contents |
|-----|----------|
| `capital_immutable_runs_v1` | Frozen run checkpoints (or hashes + blob store) |
| `capital_alternate_timelines_v1` | Fork records + fork run state |
| `capital_rng_tape_v1` | Optional per-run RNG log |

Register in `storageRegistry.ts` when implemented — not in this design PR.

---

### Relationship to existing systems

| System | Relationship |
|--------|--------------|
| **WWYD** | Social disagreement — stays **non-sim**. Do not claim fork outcomes. |
| **DecisionTimeline** | Source metadata for fork UI; promote to `ImmutableRunRecord` with checkpoint |
| **Consequence engine** | Best path for **T1 authored branch** on spine Takes |
| **Social objects** | `RunObject` parent → fork run as child with `role: "forked_from"` |
| **EventDeck QA seed** | Template for production seed + tape (B3, B4) |

---

## Phased roadmap

### Phase 0 — Investigation & schema (this document)

- Blockers documented
- Design types + `assessForkFeasibility()`
- No production fork UI

### Phase 1 — Run checkpoint capture

- On minigame complete: persist `RunCheckpoint` (economy + character + session + seed if any)
- Immutable append-only store keyed by `runId`
- Still no fork execution

### Phase 2 — Production RNG discipline

- Seed all stochastic modules OR log RNG tape
- Persist tape on run complete
- Economy phase: store roll value or use seeded stream

### Phase 3 — Consequence engine adapter (spine)

- `commitDecision` from Cove/Paycheck/Credit Takes
- T1 authored alternate branches queryable
- UI: authored-only fork for spine decisions only

### Phase 4 — Fork execution engine

- Implement fork algorithm for T2/T3 tiers
- `capital_alternate_timelines_v1` persistence
- Alternate play session (may be read-only sim forward)

### Phase 5 — Alternate Timeline UI

- “What if I chose differently?” in replay when `assessForkFeasibility.safeToFork`
- Blocker honest fallback → WWYD

---

## Recommendation

**Do not implement Alternate Timeline execution in production until Phase 1–2 clear B1–B4 for the target decision class.**

Safe near-term:

- Keep **WWYD** for disagreement gameplay
- Integrate **consequence engine** for spine Takes (Phase 3) for honest authored branches
- Build **checkpoint + RNG tape** infrastructure before any fork UI promises simulation

Use `assessForkFeasibility()` at the decision point — if blockers remain, show documented reason instead of hacking around lossy replay data.

---

## Tests

```bash
npm test -- src/simulation/alternateTimeline/alternateTimeline.test.ts
```

Schema validation + feasibility assessment against documented blockers.
