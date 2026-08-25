# Capital — Community Flywheel Architecture Audit

**Status:** Architecture audit (no production code changes)  
**Date:** 2026-08-25  
**Scope:** Map the existing Capital repository to the long-term community flywheel and propose the smallest safe first implementation.

**Flywheel target:**

```
PLAY → DECIDE → EXPERIENCE → REMEMBER → SHARE → DISCUSS → REMIX → CREATE → DISCOVER → BELONG → RETURN
```

**Companion docs:** [iconic-path.md](../iconic-path.md) · [player-fantasy-and-loop.md](../player-fantasy-and-loop.md) · [design/CURRENT_SYSTEM_MAP.mmd](../design/CURRENT_SYSTEM_MAP.mmd) · [design/PLAYER_HISTORY_SYSTEM.md](../design/PLAYER_HISTORY_SYSTEM.md) · [security/data-and-database.md](../security/data-and-database.md)

---

## Executive summary

Capital is a **local-first, static-deployed** financial-literacy game (Vite + React + TypeScript, GitHub Pages). The primary product is **Islands mode** (`IslandsApp`), orchestrated around a signature loop: irreversible Take → Harbor scar → Plinth share PNG → Piggy homecoming → day-2 return.

The flywheel is **already strong through RETURN** for single-player retention and **through SHARE** for outbound social objects. Community stages beyond local device sharing are **partially scaffolded** (Vibe Studio, Family Room paste-JSON) but **intentionally frozen** without a backend.

| Stage | Maturity | Primary code |
|-------|----------|--------------|
| PLAY | Shipped | `IslandsApp`, minigames, party board, 3D world |
| DECIDE | Shipped | Dialogue, scenario deck, deal A/B/Wait, irreversible Takes |
| EXPERIENCE | Shipped | Money Structures, scar spectacle, Talk Battles |
| REMEMBER | Shipped | `worldMemory`, `decisionTimeline`, `harborScars` |
| SHARE | Shipped | `weeklyShareCard.ts`, Plinth freeze-frame PNG |
| DISCUSS | Scaffold | NPC Talk only; no player-to-player threads |
| REMIX | Stub | JSON import/export; no lineage |
| CREATE | Partial | `VibeCodeStudio` (local); legacy creator unwired |
| DISCOVER | Local only | Studio Gallery on device; progression `discovered` |
| BELONG | Local myth | Family Room paste-JSON; explicit no-fake-multiplayer freeze |
| RETURN | Shipped | `harborRitual`, day-2 echo, homecoming |

**Recommendation:** Extend existing abstractions (`VibeLevel`, `DecisionTimeline`, analytics) with **provenance metadata + flywheel telemetry** before any backend. Do not introduce parallel community systems.

---

## 1. Current architecture overview

### 1.1 Boot and routing

```
index.html → main.tsx → App.tsx → IslandsApp.tsx
```

- **No React Router.** Navigation is a finite view state machine inside `IslandsApp`.
- **Views:** `home | travel | voyage | explore | island | chapter | arcade | studio`
- **Legacy modes** (Creative / Structured) remain behind `?legacy=1`; Islands is default.
- **Feature flags:** `src/islands/featureFlags.ts` (`ISLANDS_ENABLED`, `ISLANDS_DEFAULT`)

### 1.2 Runtime shell

`IslandsApp.tsx` (~2,200 lines) is the central orchestrator:

- Loads island content (`content/loader.ts` + `*.islands.json`)
- Holds `IslandSaveV1` in React state; persists via debounced dual-write
- Routes views inside `GameScreenStack` + `GameViewport` (`src/game-ui/`)
- Overlays: Talk Battle, minigames, scar spectacle, mastery quiz, share card

### 1.3 Persistence layers

Capital uses **no server database today**. Persistence is layered:

| Layer | Storage | Key types |
|-------|---------|-----------|
| Primary game save | Spark KV + `localStorage` mirror | `IslandSaveV1` (`island_save_v1`) |
| App profile | `useKV` → `localStorage` | `UserProfile`, `GameScore[]` |
| Decision replay | `localStorage` | `DecisionTimeline[]` (`decision_timeline_v1`) |
| Community levels | `localStorage` | `VibeLevel[]` (`financequest_community_levels_v1`) |
| Family Room | encrypted localStorage | `FamilyRoom` (`capital_family_room_v1`) |
| Analytics | Spark KV / localStorage | `AnalyticsEvent[]` |
| Vault key material | IndexedDB | encryption only — not game data |

**Save pipeline:** `loadIslandSave()` → React `save` state → `updateSave()` mutations → 120ms debounce → `persistIslandSave()`.

There is **no `useSave` hook** — save mutations are local callbacks inside `IslandsApp`.

**Future hook:** `UserDatabase` interface in `src/security/db.ts` (`LocalEncryptedDb` today; `RemoteUserDb` documented for Workers/D1 or Supabase).

### 1.4 Content system

Three parallel registries (no unified content registry):

| Registry | Loader | Schema |
|----------|--------|--------|
| Islands | `content/loader.ts` (glob) | `IslandsContentSchema` in `schemas.ts` |
| Scenario decks | `content/events/engine.ts` | `EventDeckSchema` |
| Minigame components | `minigames/registry.ts` | lazy map by `componentId` |
| Mechanic modules | `mechanics/registry.ts` | `ModuleRef[]` in island JSON |
| Assets | `content/assets/schema.ts` | attribution registry |

Validation gate: `npm run content:validate` → `src/qa/contentValidation.test.ts`.

### 1.5 Simulation and economy

Simulation is **distributed**, not a single kernel:

| Subsystem | File | Role |
|-----------|------|------|
| Macro economy | `economy.ts` | Boom / normal / recession phases |
| Personal cashflow | `voyagerLedger.ts` | Income, expenses, holdings, deals |
| Party board | `partyBoard.ts` | 16-space loop, dice, space resolution |
| Board economy | `boardEconomy.ts` | Harbor cashflow vs era vs classic patterns |
| Harbor deals | `harborOpportunity.ts` | Commit A / B / Wait on board |
| Scenario deck | `content/events/engine.ts` | Weighted `ScenarioEvent` draws |
| Mechanic engine | `mechanics/engine.ts` | Composable minigame `SessionState` |
| Consequence engine | `simulation/consequence/` | Causal delayed effects (new, isolated from save) |

### 1.6 UI architecture

- **Screen stack:** `GameScreenStack` with slide transitions
- **HUD shell:** `GameHudLayout`, `GamePanel`, `GameModal`
- **3D world:** React Three Fiber in `world3d/` (Harbor plaza, carpet, Money Structures, archipelago map)
- **Overlays:** cinematic layers (scar spectacle, take hush, day-2 echo) sit above walkable views

### 1.7 Character system

| Layer | File | Types |
|-------|------|-------|
| Player avatar | `character.ts` | `CapitalCharacter` (base, color, accessory, companion) |
| Money Mascot cast | `moneyCast.ts` | `MoneyMascot`, `MoneyMascotId`, series leads |
| NPC personas | `npcPersonas.ts`, `harborNpcLives.ts` | casting + ambient life |
| Party rivals | `partyRivals.ts` | rival captain mascots on board |

### 1.8 Event systems (two layers)

**A. Scenario / economic events (data-driven)**

- `ScenarioEvent`, `EventDeck`, `EventChoice`, `EventEffect` in `content/events/types.ts`
- Wired through `EventDeckModule` into modular minigames

**B. In-session pub/sub (atmospheric)**

- `gameSystems/eventChannel.ts` — `GameEventMap` bus
- `worldDirector.ts` — coach/atmosphere heuristics

**C. World memory (persistent narrative)**

- `worldMemory.ts` — `HarborScar`, `IrreversibleChoiceRecord`, `VoyagerStance`, `NpcMemoryEntry`
- Stored on `IslandSaveV1`, not separate DB

### 1.9 Analytics and authentication

**Analytics** (`src/islands/analytics.ts`):

- Events: session, screen, tutorial, quest, minigame, dialogue, island_entered, settings
- **Missing flywheel events:** share, publish, remix, family_room, gallery
- Export: `AnalyticsExportView.tsx` (CSV/JSON for playtest)
- SRE ops: `src/sre/telemetry.ts` → optional `VITE_TELEMETRY_URL`

**Authentication** (`src/hooks/use-auth.ts`):

- GitHub Spark auth when available (`window.spark.user()`)
- Profile in KV `user-auth-profile`
- **Not wired to Islands save identity** — voyager name comes from `CapitalCharacter.name`

**API / database:** None deployed. Static GitHub Pages only.

### 1.10 Tests

| Layer | Tool | Location |
|-------|------|----------|
| Unit | Vitest | `src/**/*.test.ts` (~53 files) |
| Content | Vitest gate | `src/qa/contentValidation.test.ts` |
| QA sim | Headless | `src/qa/runMinigameTest.ts` |
| E2E | Playwright | `e2e/*.spec.ts` + `__QA__` bridge |
| CI | `npm run qa:ci` | test + content + lint + security |

---

## 2. Flywheel mapping

### PLAY

**What exists**

- Full Islands product: Harbor hub, archipelago travel, carpet voyage, shore explore, party board, chapter quests, arcade, studio
- 25+ lazy-loaded minigames via `minigames/registry.ts`
- 3D walkable worlds (`WalkableHarborView`, `WalkableIslandExplore`, Money Structure interiors)
- FTUE: Castle Grounds guided intro, Ashore comprehension, carpet boot

**Key files:** `IslandsApp.tsx`, `views/*`, `world3d/*`, `chapterLoop.ts`, `mainCourse.ts`

**Gap for community:** Sessions are not serializable as shareable "runs" for spectators or remix seeds.

---

### DECIDE

**What exists**

- **Dialogue choices** with effects (`DialogueEffect`: startQuest, setIrreversible, addScar)
- **Scenario deck choices** (`EventChoice` → `EventEffect[]`)
- **Harbor board deals** — Commit A / B / Wait (`harborOpportunity.ts`, `IslandBoardView.tsx`)
- **Irreversible Takes** on spine islands (Cove, Paycheck, Credit)
- **Mastery quizzes** post-minigame
- **Learning profile variants** (`ProfileText`, `ProfileNumber`) per Explorer / Apprentice / Strategist

**Key files:** `types.ts` (DialogueGraph), `content/events/types.ts`, `harborOpportunity.ts`, `worldMemory.ts`

**Gap:** No unified `Decision` type across dialogue, deck, and board — each subsystem has its own choice shape.

---

### EXPERIENCE

**What exists**

- Signature cinema: Take hush → scar spectacle → Plinth camera lock
- Money Structures (Coin Jar, Ledger Bank, Payroll Tower, Interest Keep)
- Talk Battles with emote sync (`dialogueActionSync.ts`)
- Organ audio/visual motifs (`moneyOrgans.ts`, `capitalSfx.ts`)
- Macro weather mood on Harbor board (`harborWeather.ts`)

**Key files:** `ScarSpectacleOverlay.tsx`, `TakeHushOverlay.tsx`, `MoneyStructureInteriorView.tsx`, `harborTalks.ts`

**Gap:** Experience is single-player embodied; no co-presence or shared spectacle rooms.

---

### REMEMBER

**What exists**

- **Harbor scars** — permanent plaques from chapter choices (`harborScars[]`)
- **Irreversible choices** — locked decision keys (`irreversibleChoices`)
- **Voyager stance** — saver / spender / risk axes
- **NPC memory** — talk counts, last choices, affinity
- **Decision timelines** — "Why it happened" replay (`decisionTimeline.ts`, `ReplayModal.tsx`)
- **Event history** — last N resolved scenario events on save
- **Voyager Ledger** — holdings and cashflow events
- **Consequence engine** (emerging) — delayed causal effects in `simulation/consequence/`

**Key files:** `worldMemory.ts`, `decisionTimeline.ts`, `replayAnalyzer.ts`, `voyagerLedger.ts`

**Gap:** Timelines live outside `IslandSaveV1` (separate localStorage key). Player History System spec exists but is not fully implemented as a unified chronicle.

---

### SHARE

**What exists (strong — protected signature loop)**

- **Harbor felt PNG** — canvas-rendered share card after scar spectacle
- **Web Share API** + download fallback (`shareHarborFeltCard`, `downloadHarborFeltCard`)
- **Plinth freeze-frame** overlay (`HarborFeltShareOverlay.tsx`)
- **Weekly ritual share text** (`harborRitual.ts` → `weeklyShareText`)
- Organ-tinted retell copy (`titleVoice.ts`, `SHARE_CARD_HEADLINE`)

**Key files:** `weeklyShareCard.ts`, `HarborFeltShareOverlay.tsx`, `ScarSpectacleOverlay.tsx`

**Gap:** Share artifacts are ephemeral PNGs — no stable artifact ID, URL, or embeddable deep link. No share analytics.

---

### DISCUSS

**What exists (weak)**

- **Talk Battles** — player ↔ NPC dialogue, not player ↔ player
- **Family Room plaque myth** — local names on Harbor scars (`familyPlaqueMythLine()`)
- **Parent dashboard** — offline discussion prompts (`ParentalDashboard.tsx`)
- **Weekly challenge "talk to 3 locals"** — NPC targets, not community

**Key files:** `TalkBattleScreen.tsx`, `familyRoom.ts`, `harborRitual.ts`

**Gap:** No comments, reactions, threads, level reviews, or activity feed. `VibeLevel.likes` is a local counter with no attribution.

---

### REMIX

**What exists (minimal)**

- **JSON import/export** for Vibe Studio levels (`communityStorage.exportLevelJson`)
- **Pedagogical "remix"** in minigame homage names (Pasaran, Mancala variants)
- **NPC lore:** `npc_brand_remix` in pop culture cast

**Key files:** `communityStorage.ts`, `levelSchema.ts`

**Gap:** No `parentLevelId`, remix chain, fork button, or derivative moderation. Import re-parses with new `id` from timestamp — lineage lost.

---

### CREATE

**What exists (partial — local UGC)**

- **VibeCode Studio** — prompt → JSON → preview → publish to local gallery
- **Four templates:** explorable-puzzle, coin-catcher, quiz-signals, budget-split
- **Harbor plaza stamps** on publish (`harborStudioMarks[]` on save)
- **Zod-validated** `VibeLevelSchema`

**Key files:** `VibeCodeStudio.tsx`, `levelSchema.ts`, `VibeLevelPreview.tsx`, `communityStorage.ts`

**Orphan / unwired (technical debt):**

- `GameCreatorStudio.tsx` — block-based creator, mock templates
- `CommunityGamesHub.tsx` — mock community games list
- `UserGamePlayer.tsx` — mock player for above

**Gap:** No cloud publish, creator profiles, moderation pipeline hookup, or stable creator IDs.

---

### DISCOVER

**What exists (local only)**

- **Studio Gallery** modal in Harbor (`loadVisibleCommunityLevels()`)
- **Progression discovery** — `save.discovered` (npcs, items, areas, islands)
- **Digression shelf** — optional side content slots
- **Travel map** — archipelago with soft locks

**Key files:** `HomeHubView.tsx`, `TravelMapView.tsx`, `digressionShelf.ts`

**Gap:** No cross-device feed, search, trending, featured levels, or import-by-link. `future-shores.islands.json` has `fs_community_dock` placeholder — not implemented.

---

### BELONG

**What exists (local myth — intentional freeze)**

- **Family Room** — 6-char invite codes, JSON export/import between devices
- **Pinned community levels** per room
- **Encrypted storage** + Zod validation on import (re-keys all member IDs)
- **SRE kill switch:** `capital_kill_familyRooms`
- **Explicit freeze:** "No fake multiplayer backend — Family Room stays local" (`iconic-path.md`)

**Key files:** `familyRoom.ts`, `security/schemas.ts` (`FamilyRoomSchema`)

**Gap:** Codes only resolve on devices that already have the room in local index — not a real join network. No shared presence, group chat, or classroom roster API.

---

### RETURN

**What exists (strong retention)**

- **Daily Harbor ritual** — Pay Day, rumors, streak (`harborRitual.ts`)
- **Weekly challenges** — talk_three, one_payday, studio_play
- **Day-2 scar echo** — `Day2EchoOverlay.tsx`
- **Harbor homecoming** — post-chapter return flow (`harborHomecoming` on save)
- **Piggy bond arc** — quiet plaza until welcome Talk Battle

**Key files:** `harborRitual.ts`, `Day2EchoOverlay.tsx`, `worldMemory.ts`, `harborTalks.ts`

**Gap:** Return loops are in-app only — no push, email, or server-side streak sync.

---

## 3. Missing domain abstractions

These abstractions would unblock community features without parallel systems:

| Abstraction | Current nearest type | Gap |
|-------------|---------------------|-----|
| **Unified Decision** | `DecisionEntry`, `EventChoice`, `DialogueChoice` | No shared interface or resolver |
| **Unified Outcome** | `EventEffect[]`, `SpaceResolvePayload`, `ConsequenceRecord` | Effects fragmented; no cross-system outcome union |
| **Run** | `SessionState`, `PartyIslandState`, QA test runs | No serializable run record linking board + deck + ledger |
| **ShareableArtifact** | PNG blob, `DecisionTimeline` JSON | No stable artifact ID, metadata envelope, or embed URL |
| **Creator** | `VibeLevel.author` string | No stable creator ID, profile, or auth binding |
| **Remix** | — | No lineage fields, fork UX, or attribution chain |
| **Circle** | `FamilyRoom`, Story Circle docs | Story Circle is narrative design; Family Room is local-only social |
| **ContentRegistry** | 4 separate loaders | No single catalog for islands + decks + UGC + assets |
| **CommunitySync** | — | No adapter for publish/discover/discuss when backend ships |
| **ProvenanceChain** | `ContentProvenance` (shipped islands only) | Not applied to UGC or player decisions |

---

## 4. Technical debt blocking community features

### 4.1 Dual product stacks

`src/game/` (legacy ECS, `EconomicSystem`, inline scenario strings) runs parallel to `src/islands/`. Community work must **extend Islands only** — legacy stack is unwired from the flywheel.

### 4.2 Fragmented persistence

| Data | Location | Problem |
|------|----------|---------|
| Game progress | `IslandSaveV1` | Version `"1"` with additive fields — no migration framework beyond Harbor/Cove split |
| Decision replay | separate `decision_timeline_v1` | Not bundled in save export; sync would miss replays |
| Community levels | `financequest_community_levels_v1` | Device-local; max 50; no author verification |
| Family Room | encrypted local index | Codes are not globally resolvable |

### 4.3 Unstable UGC IDs

`createStarterLevel()` generates `id: community_${Date.now()}` — collisions possible, no content hash, remix lineage impossible to verify.

### 4.4 Orphan community UI

`CommunityGamesHub`, `GameCreatorStudio`, `UserGamePlayer` have **zero imports** in the live Islands app — dead code paths that confuse future community work.

### 4.5 Analytics blind spot

`AnalyticsEventName` has no community events. Cannot measure flywheel conversion (share → return → create) without extending the enum and tracking calls.

### 4.6 Identity split

- Voyager name: `CapitalCharacter.name` on save
- GitHub auth: `user-auth-profile` KV (legacy modes)
- Vibe author: free-text string

No single **Creator identity** links auth → save → UGC → share artifacts.

### 4.7 No API layer

`UserDatabase` interface exists but Islands save does not use it. Adding sync requires adapter work on save, community levels, and family rooms simultaneously.

### 4.8 Consequence engine isolation

`simulation/consequence/` is intentionally isolated from `IslandSaveV1`. Community remix/provenance should **hook into** `SourceAction` / causal hops rather than duplicating.

---

## 5. Systems that should remain single-player (for now)

Per [iconic-path.md](../iconic-path.md) freeze and product law:

| System | Rationale |
|--------|-----------|
| **Spine Takes** (Cove / Paycheck / Credit) | Irreversible personal myth; shared Takes would dilute scar spectacle |
| **Harbor scar spectacle + Plinth share** | Outbound artifact, not inbound multiplayer room |
| **Voyager Ledger / personal cashflow** | Private financial state; co-op ledger is a different product |
| **Talk Battles with NPCs** | Coach layer; not a chat product |
| **Party board rivals** | AI mascots, not human opponents |
| **Macro economy phase** | World atmosphere; not a live market |
| **Real-time co-presence on Harbor plaza** | Requires backend, conflicts with iconic depth-first mandate |
| **Server-backed Family Room sync** | Explicitly frozen until real auth + COPPA path |
| **Global discovery feed / trending** | Needs moderation + infra; local gallery sufficient for now |
| **Cross-player DISCUSS** | No moderation, no COPPA classroom model yet |

**Safe to deepen locally:** Vibe Studio create/play, JSON share between devices, Family Room paste-import, Plinth PNG share, decision timeline export.

---

## 6. Reusable primitives

### Scenario

**Use:** `ScenarioEvent` + `EventDeck` (`content/events/types.ts`)

```typescript
ScenarioEvent {
  id, title, prompt, triggers, choices, explanation, weight, tags
}
```

Loaded from `src/content/events/*.json`. Engine: `drawFromDeck`, `resolveChoice`.

**Extend for community:** Parameterized scenario packs with `ContentProvenance` + version field; user-authored decks as `VibeLevel`-like JSON with deck schema.

---

### Run

**Partial:** `SessionState` in `mechanics/engine.ts` (live minigame session)

```typescript
SessionState { game: GameState; modules: Record<string, ModuleState> }
```

**Also relevant:** `PartyIslandState`, `ScenarioDeckState`, QA `EventDeckTestRunConfig`.

**Proposed wrapper (future, no code yet):**

```typescript
CapitalRun {
  id: string
  startedAt: string
  context: { islandId, questId?, minigameId?, boardTurn? }
  session?: SessionState
  deck?: ScenarioDeckState
  ledgerSnapshot?: VoyagerLedger
  timeline?: DecisionTimeline
}
```

Serialize at minigame/board session end — do not invent parallel session storage.

---

### Decision

**Canonical replay shape:** `DecisionEntry` in `decisionTimeline.ts`

Also:
- `DialogueChoice` + `DialogueEffect` (narrative)
- `EventChoice` (scenario deck)
- `BoardDealChoices` commit A/B/Wait (Harbor board)
- `SourceAction` in consequence engine (causal graph)

**Unification path:** Map all choice sites to `DecisionEntry`-compatible records at resolution time (already done for minigames in `ModularMinigame.tsx`; extend to board deals and dialogue).

---

### Outcome

**Fragmented today:**

| Source | Shape |
|--------|-------|
| Scenario deck | `EventEffect[]` |
| Board spaces | `SpaceResolvePayload` |
| Consequence engine | `ConsequenceRecord` with domains + horizons |
| Dialogue | `DialogueEffect` union |

**Unification path:** Treat `ConsequenceRecord` as the long-term outcome type; map `EventEffect` and `SpaceResolvePayload` into it at boundaries. See `docs/simulation/CONSEQUENCE_SCHEMA.md`.

---

### Character

| Role | Type | File |
|------|------|------|
| Player | `CapitalCharacter` | `character.ts` |
| NPC / mascot | `MoneyMascot` | `moneyCast.ts` |
| Cast on island | `IslandNpc` | `types.ts` |

Community: Creator profile should reference `CapitalCharacter` + optional auth user ID — not a third naming scheme.

---

### Economic Event

| Kind | Type | File |
|------|------|------|
| Scenario card | `ScenarioEvent` | `content/events/types.ts` |
| Board deal | `DealOffer` | `voyagerLedger.ts` |
| Ledger tick | `LedgerEvent` | `voyagerLedger.ts` |
| Macro phase | `EconomyState` | `economy.ts` |
| Resolved audit | `ResolvedEvent`, `SavedEvent` | events/types, islands/types |

---

### Timeline

| Kind | Type | Storage |
|------|------|---------|
| Decision replay | `DecisionTimeline` | `decision_timeline_v1` |
| Consequence graph | `ConsequenceRecord[]` | isolated sim (future: save-linked) |
| Player history (spec) | `HistoryEvent` | not implemented — see PLAYER_HISTORY_SYSTEM.md |
| Story Circle | design doc beats | per-island `story-circle.md` |

**Prefer:** Extend `DecisionTimeline` + Plinth/Memory surfaces before new timeline stores.

---

### Shareable Artifact

| Artifact | Format | Stable ID? |
|----------|--------|------------|
| Harbor felt card | PNG (canvas) | No |
| Decision timeline export | JSON | timeline `id` (UUID-like) |
| Vibe level export | JSON | level `id` (weak) |
| Family room export | JSON | room `code` (local) |
| Progress backup | encrypted envelope | user-scoped |

**Proposed envelope (future):**

```typescript
ShareableArtifact {
  id: string              // uuid
  kind: "harbor_felt" | "decision_timeline" | "vibe_level" | "run_recap"
  contentVersion: number
  contentHash: string     // sha256 of canonical JSON
  createdAt: string
  creatorId?: string
  parentArtifactId?: string
  payload: Blob | object
}
```

---

### Creator

**Today:** `VibeLevel.author: string` (display name only)

**Future:**

```typescript
Creator {
  id: string              // stable — auth user id or device-scoped uuid
  displayName: string
  character?: CapitalCharacter
  createdAt: string
}
```

Bind on first Vibe publish; never trust imported JSON author fields (same pattern as Family Room host re-keying).

---

### Remix

**Today:** Manual JSON paste; no lineage.

**Future fields on `VibeLevel`:**

```typescript
parentLevelId?: string
remixChain?: string[]     // ordered ancestor ids
forkedAt?: string
contentHash: string
```

UX: "Remix in Studio" from gallery → pre-fill template with attribution stamp.

---

### World

| Concept | Type | Scope |
|---------|------|-------|
| Shipped island | `IslandDefinition` | content JSON |
| Genre lens | `GenreWorld` | `genreWorlds.ts` |
| Player world memory | `HarborScar`, stance, NPC memory | save |
| 3D place | walkable views | `world3d/` |

Community worlds = UGC `VibeLevel` instances, not new outer islands (iconic freeze).

---

### Circle

| Meaning | Implementation |
|---------|----------------|
| **Story Circle** | 8-beat narrative template per island (`docs/islands/*/story-circle.md`) |
| **Family Circle** | `FamilyRoom` — local household/classroom |
| **Future community circle** | Server-issued join tokens + pinned artifacts — not before auth |

Do not conflate Story Circle beats with social graph "circles."

---

## 7. Stable IDs and versioning

### Require stable IDs (never rename without migration)

| Object | ID source | Version field |
|--------|-----------|---------------|
| Island content | `IslandDefinition.id` in JSON | `IslandsContent.version` |
| Quest / NPC / item / minigame | IDs in island JSON | content pack version |
| Scenario event | `ScenarioEvent.id` | deck file implicit |
| Event deck | `EventDeck.deckId` | — |
| Harbor scar | `HarborScar.id` | — |
| Irreversible decision | effect `key` string | — |
| Dialogue graph | `DialogueGraph.id` | — |
| Mechanic module | registry key string | module config schema |
| Money mascot | `MoneyMascotId` | cast is append-only |
| Vibe level | **needs upgrade** — use UUID + contentHash | add `contentVersion` |
| Decision timeline | `DecisionTimeline.id` | — |
| Share artifact | **needs** UUID at creation | `contentVersion` |
| Creator | **needs** stable id when auth ships | — |

### Versioning rules

1. **`IslandSaveV1.version`** stays `"1"` with additive optional fields — document every new field in types + migration in `save.ts`.
2. **Content JSON** — bump `IslandsContent.version` on breaking schema changes; Zod catches in CI.
3. **UGC JSON** — add `schemaVersion` to `VibeLevelSchema`; reject unknown versions on import.
4. **Share artifacts** — include `contentHash` so PNG/card templates can evolve without breaking old links.
5. **Never trust imported author/host IDs** — re-key on import (Family Room pattern).

---

## 8. Provenance and remix ancestry (future)

### Design principles

1. **Extend `ContentProvenance`** (already on shipped islands) to UGC and scenarios.
2. **Chain ancestry on fork**, not on edit-in-place.
3. **Hash content** for integrity; IDs for graph edges.
4. **Re-key untrusted imports** — never accept foreign `author` or `hostId` verbatim.

### Proposed ancestry graph

```
Creator (stable id)
  └── VibeLevel (id, contentHash, schemaVersion)
        └── parentLevelId? → ancestor chain remixChain[]
              └── ShareableArtifact (harbor_felt PNG linked to scar id + timeline id)
                    └── DecisionTimeline (entries reference eventId, choiceId)
                          └── HarborScar (choiceId, islandId)
```

### Import flow (local-first, no backend)

1. User imports JSON level.
2. Validate with Zod; compute `contentHash`.
3. Assign new local `id`; preserve `parentLevelId` from import as `remixChain[0]`.
4. Set `author` from local Creator profile, not imported string.
5. Stamp `forkedAt` timestamp.

### When backend ships

- Store levels by `contentHash` (dedupe identical content).
- Store ancestry edges in `remix_edges(parent_id, child_id, creator_id)`.
- Moderation queue keyed by `contentHash`.
- Share URLs: `/Capital/level/{contentHash}` or artifact id.

### Hook points in existing code

| Hook | File |
|------|------|
| Level publish | `saveCommunityLevel()` |
| Level import | `importLevelJson()` |
| Share complete | `shareHarborFeltCard()` |
| Scar creation | `recordScar()` in `worldMemory.ts` |
| Decision capture | `saveTimeline()` in `decisionTimeline.ts` |
| Consequence commit | `simulation/consequence/engine.ts` |

---

## 9. Architecture diagram

### Current system (community-relevant slice)

```mermaid
flowchart TB
  subgraph CLIENT["Browser SPA — GitHub Pages"]
    APP["IslandsApp"]
    SAVE["IslandSaveV1<br/>Spark KV + localStorage"]
    TL["DecisionTimeline<br/>localStorage"]
    UGC["VibeLevel[]<br/>localStorage"]
    FR["FamilyRoom<br/>encrypted local"]
    ART["Share PNG<br/>ephemeral blob"]
  end

  subgraph PLAY_LOOP["Single-player loop"]
    PLAY["PLAY<br/>board · minigames · 3D"]
    DECIDE["DECIDE<br/>dialogue · deck · deals"]
    EXP["EXPERIENCE<br/>spectacle · structures"]
    REM["REMEMBER<br/>scars · timelines"]
  end

  subgraph COMM["Community scaffold — local only"]
    SHARE["SHARE<br/>Plinth PNG"]
    CREATE["CREATE<br/>Vibe Studio"]
    DISC["DISCOVER<br/>Studio Gallery"]
    BEL["BELONG<br/>Family Room JSON"]
    RET["RETURN<br/>harborRitual · day2"]
  end

  subgraph MISSING["Not built"]
    DISCUSS["DISCUSS"]
    REMIX["REMIX lineage"]
    BACKEND["API · Auth · DB"]
  end

  APP --> SAVE
  APP --> PLAY_LOOP
  PLAY --> DECIDE --> EXP --> REM
  REM --> SHARE
  SHARE -.->|no artifact ID| ART
  CREATE --> UGC --> DISC
  BEL --> FR
  REM --> RET
  RET --> PLAY
  DISCUSS & REMIX & BACKEND -.-> MISSING
```

### Target layering (extend, don't fork)

```mermaid
flowchart LR
  subgraph PRIMITIVES["Shared primitives"]
    DEC["DecisionEntry"]
    OUT["ConsequenceRecord"]
    ART2["ShareableArtifact"]
    PROV["ProvenanceChain"]
  end

  subgraph EXISTING["Existing systems"]
    ISLANDS["IslandSaveV1"]
    STUDIO["VibeLevel"]
    TIMELINE["DecisionTimeline"]
    CONSEQ["Consequence engine"]
  end

  subgraph FUTURE["Future adapter"]
    SYNC["CommunitySync<br/>UserDatabase remote"]
  end

  ISLANDS --> DEC
  STUDIO --> PROV
  TIMELINE --> ART2
  CONSEQ --> OUT
  DEC --> OUT
  ART2 --> SYNC
  PROV --> SYNC
```

---

## 10. Smallest safe first implementation

**Goal:** Deepen the flywheel on device without backend, fake multiplayer, or map widening. Extend existing types only.

### Phase 0 — Audit complete ✓

This document. No production code changes.

### Phase 1 — Provenance + telemetry (recommended first ship)

**Scope:** ~3 files extended, ~2 test files, zero new subsystems.

1. **Extend `VibeLevelSchema`** (`levelSchema.ts`)
   - Add optional: `schemaVersion`, `contentHash`, `parentLevelId`, `remixChain`, `forkedAt`
   - Compute hash on publish/import (canonical JSON stringify)
   - Preserve backward compatibility — all new fields optional

2. **Remix in Studio** (`VibeCodeStudio.tsx`, `HomeHubView.tsx` gallery)
   - Gallery row action: "Remix" → opens Studio with cloned level, new id, `parentLevelId` set, author from local voyager name
   - Show attribution line: "Remix of {title} by {author}"

3. **Flywheel analytics** (`types.ts` AnalyticsEventName + call sites)
   - Add: `share_completed`, `share_downloaded`, `level_published`, `level_played`, `level_remixed`, `family_room_created`, `family_room_joined`, `gallery_opened`
   - Track in: `shareHarborFeltCard`, `saveCommunityLevel`, `bumpPlays`, Family Room create/join, gallery modal open
   - No backend required — existing analytics export picks them up

4. **Tests**
   - Unit: hash stability, remix chain on import, analytics enum guard
   - No e2e required for phase 1

**Explicit non-goals for Phase 1:**
- No API, no cloud gallery, no comments
- No changes to Family Room join semantics
- No new outer islands
- Do not wire orphan `CommunityGamesHub` / `GameCreatorStudio`

### Phase 2 — Shareable artifact envelope (optional follow-up)

1. Introduce `ShareableArtifact` type in `src/islands/artifacts/` (new module — thin wrapper only)
2. Wrap existing PNG + timeline export under common metadata
3. Optional: export timeline alongside share PNG as JSON download bundle

### Phase 3 — Backend (when product + COPPA ready)

1. Implement `RemoteUserDb` per `docs/security/data-and-database.md`
2. Server-issued Family Room tokens
3. Published levels by `contentHash` with moderation queue
4. Deep links for discover — static front-end remains

---

## Appendix A — File index (community-relevant)

| Area | Paths |
|------|-------|
| Orchestrator | `src/islands/IslandsApp.tsx` |
| Save | `src/islands/save.ts`, `types.ts` |
| World memory | `src/islands/worldMemory.ts` |
| Decisions / replay | `src/islands/decisionTimeline.ts`, `ReplayModal.tsx` |
| Share | `src/islands/views/weeklyShareCard.ts`, `HarborFeltShareOverlay.tsx` |
| Create / UGC | `src/islands/studio/VibeCodeStudio.tsx`, `levelSchema.ts`, `communityStorage.ts` |
| Belong | `src/islands/familyRoom.ts` |
| Return | `src/islands/harborRitual.ts`, `Day2EchoOverlay.tsx` |
| Scenarios | `src/content/events/types.ts`, `engine.ts` |
| Consequences | `src/simulation/consequence/` |
| Analytics | `src/islands/analytics.ts`, `analytics/funnel.ts` |
| Auth / DB | `src/hooks/use-auth.ts`, `src/security/db.ts` |
| Storage registry | `src/security/storageRegistry.ts` |
| Orphan UI | `src/components/CommunityGamesHub.tsx`, `GameCreatorStudio.tsx`, `UserGamePlayer.tsx` |
| Tests | `src/qa/signatureLoop.test.ts`, `e2e/signature-loop.spec.ts` |
| Canon freeze | `docs/iconic-path.md` |

---

## Appendix B — Relationship to existing design audits

This audit **complements** (does not replace):

- `docs/design/CAPITAL_MASTER_AUDIT.md` — whole-product design health
- `docs/design/DECISION_AUDIT.md` — decision surfaces
- `docs/design/PLAYER_HISTORY_SYSTEM.md` — chronicle spec (future REMEMBER depth)
- `docs/simulation/CONSEQUENCE_SCHEMA.md` — outcome unification path
- `docs/design/CURRENT_SYSTEM_MAP.mmd` — runtime topology snapshot

Community flywheel work should respect **iconic path freeze** and prefer **extending** `DecisionTimeline`, `VibeLevel`, `ContentProvenance`, and `UserDatabase` over new parallel stores.

---

*End of audit. No production code was modified to produce this document.*
