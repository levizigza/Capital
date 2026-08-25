# Capital Social Object Schema

**Status:** Implemented (local-first; no social networking)  
**Code:** `src/social/`  
**Companion:** [COMMUNITY_FLYWHEEL_AUDIT.md](./COMMUNITY_FLYWHEEL_AUDIT.md)

---

## Purpose

Capital needs a **typed social object model** before any share / discuss / remix / discover backend ships. This module defines envelopes that wrap gameplay artifacts with stable identity, provenance, permissions, and hierarchy — without changing existing `VibeLevel`, `DecisionTimeline`, or `FamilyRoom` schemas.

**Non-goals (this PR):**

- No feeds, comments, reactions, or follow graph
- No API or remote sync
- No changes to Islands UI flows

---

## Hierarchy

Social objects form a **containment tree** (parent → child):

```
Creator
├── Circle          (household / classroom — local myth today)
└── World           (island / place)
    └── Scenario    (playable scenario, deck, or UGC level)
        └── Run     (one play session)
            └── Decision
                └── Event   (economic / narrative beat)
```

**Event** may also attach to **Run** or **Scenario** when a decision parent does not exist yet (e.g. ambient ledger events).

### Parent rules

| Kind | Required parent | Allowed parent kinds |
|------|-----------------|----------------------|
| `creator` | — | — |
| `circle` | `creator` | `creator` |
| `world` | `creator` | `creator` |
| `scenario` | `world` | `world` |
| `run` | `scenario` | `scenario` |
| `decision` | `run` | `run` |
| `event` | — | `decision`, `run`, `scenario` |

Validation: `validateParentKinds()` in `src/social/hierarchy.ts`.

---

## Envelope (every object)

All kinds share these fields:

| Field | Type | Purpose |
|-------|------|---------|
| `id` | `string` | Stable prefixed id (`cr_`, `sc_`, …) via UUID |
| `kind` | `SocialObjectKind` | Discriminator |
| `ownerId` | `string` | Creator id that owns permissions |
| `visibility` | `private \| unlisted \| circle \| public` | Future access control |
| `createdAt` | ISO string | Creation time |
| `updatedAt` | ISO string | Last mutation |
| `version` | `number` | Content version (starts at 1) |
| `provenance` | `SocialProvenance` | Source, content hash, original creator |
| `parents` | `ParentRef[]` | Containment / membership edges |
| `permissions` | `SocialPermissions` | Owner capability flags (discuss/react/follow/save/remix/share/edit/view) |
| `share` | `ShareMetadata` | Title, description, share count, shareable flag |
| `moderation` | `ModerationState` | draft / pending_review / approved / hidden / rejected |
| `remixSource` | `RemixSource?` | Parent object + ancestor chain |
| `legacyRef` | `LegacyRef?` | Link to pre-social Capital artifact |

Kind-specific payload lives in **`body`**.

---

## Kind bodies

### Creator

```typescript
{ displayName, characterBase?, avatarEmoji? }
```

Self-owned: `ownerId === id`.

### Circle

```typescript
{ name, inviteCode?, memberIds[], pinnedObjectIds[] }
```

Maps from `FamilyRoom` via adapter (legacy ref `family_room`).

### World

```typescript
{ islandId?, name, description?, themeId? }
```

Maps from `IslandDefinition` (`island_definition` legacy ref).

### Scenario

```typescript
{ title, description?, deckId?, scenarioEventId?, template?, tags[] }
```

Maps from `VibeLevel` (`vibe_level`) or `ScenarioEvent` (`scenario_event`).

### Run

```typescript
{ success?, score?, startedAt, completedAt?, islandId?, questId?, minigameId? }
```

Maps from `DecisionTimeline` (`decision_timeline`).

### Decision

```typescript
{ chosenLabel, chosenIndex, alternatives[], eventTitle?, explanation?, stateDiff? }
```

Maps from `DecisionEntry`.

### Event

```typescript
{ eventId?, eventTitle, deckId?, economicKind? }
```

Maps from `HarborScar` (`harbor_scar`) or future ledger/board hooks.

---

## Provenance

```typescript
SocialProvenance {
  source: "authored" | "imported" | "remixed" | "system" | "legacy"
  contentHash?: string      // 16-hex SHA-256 prefix of canonical body JSON
  originalCreatorId?: string
  importNote?: string
}
```

- **Hash:** `stableStringify()` + `computeContentHash()` / `computeContentHashSync()`
- **Remix:** `remixSource.remixChain` = ordered ancestor ids (oldest first), max 32

---

## Permissions

Stored on each object for future enforcement. Two helpers:

- `defaultOwnerPermissions(kind, visibility)` — assigned at creation
- `defaultAudiencePermissions(visibility, kind)` — for future non-owner access

Owner gets full capabilities on private objects. Public scenarios allow audience remix; public decisions/runs do not.

---

## Persistence

| Key | Shape |
|-----|-------|
| `capital_social_objects_v1` | `SocialObjectStoreV1` |

```typescript
SocialObjectStoreV1 {
  schemaVersion: 1
  updatedAt: string
  deviceCreatorId?: string
  objects: Record<string, SocialObject>
}
```

### Migrations

| From | To | Action |
|------|-----|--------|
| v0 (missing / null) | v1 | `emptyStoreV1()` |
| v1 | v1 | parse + validate |

Entry: `migrateSocialObjectStore()` in `src/social/migrations/index.ts`.

Registered in `SENSITIVE_LOCAL_KEYS` for encrypted wipe via `eraseAllUserData()`.

**Future remote DB:** implement `UserDatabase` rows keyed by `SocialObject.id` + `contentHash`; keep Zod schema as server validation contract per `docs/security/data-and-database.md`.

---

## API surface

```typescript
// Factories
createCreatorObject / createCircleObject / createWorldObject / ...
createRemixSource / bumpSocialObjectVersion

// Store
loadSocialObjectStore / persistSocialObjectStore / upsertSocialObject
getSocialObject / deleteSocialObject / querySocialObjectsBy*
ensureDeviceCreator / findByLegacyRef

// Legacy adapters (opt-in, non-breaking)
socialObjectFromVibeLevel / socialObjectFromDecisionTimeline / ...
remixScenarioObject
```

Import from `@/social` or `src/social/index.ts`.

---

## Backward compatibility

1. **Legacy JSON unchanged** — `VibeLevel`, `DecisionTimeline`, `FamilyRoom` schemas untouched.
2. **Opt-in adapters** — wrap at publish/import boundaries when ready.
3. **Dedup via `legacyRef`** — second adapter call returns existing social object id.
4. **Separate store key** — does not alter `IslandSaveV1` version `"1"`.
5. **Orphan UI untouched** — `CommunityGamesHub` etc. remain unwired.

---

## Architectural decisions

| Decision | Rationale |
|----------|-----------|
| Discriminated union by `kind` | Type-safe bodies; Zod `discriminatedUnion` for validation |
| Prefixed ids | Debuggable; kind inferable without index |
| Creator self-ownership | Root of permission tree; `deviceCreatorId` on store |
| Hierarchy validation at upsert | Fail fast before corrupt graphs |
| Permissions stored now, enforced later | Schema-first for backend contract |
| Legacy adapters in separate module | Clear boundary; no circular imports from islands |
| localStorage v1 before remote DB | Matches static Pages deploy; migration path documented |
| Event flexible parents | Economic beats attach at decision, run, or scenario layer |

---

## Tests

```bash
npm test -- src/social/socialObject.test.ts
```

Covers: ids, hierarchy, envelope fields, remix chain, permissions, hash stability, migrations, store CRUD, legacy adapters.

---

## Next steps (not in this PR)

1. Call adapters from Vibe Studio publish and Plinth share completion
2. Add flywheel analytics events when social objects are created/shared
3. Implement `RemoteUserDb` sync using same Zod schemas
4. Wire moderation queue when UGC cloud publish ships

---

*See also: [COMMUNITY_FLYWHEEL_AUDIT.md](./COMMUNITY_FLYWHEEL_AUDIT.md) Phase 1 recommendations.*
