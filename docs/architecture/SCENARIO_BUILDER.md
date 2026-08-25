# Capital Scenario Builder

Beginner-friendly guided creation for economic scenarios — **no public publishing** in this iteration.

## Design principles

| Principle | How it shows up |
|-----------|-----------------|
| **Low floor** | Pick a template → tweak a few fields → playtest in under 5 minutes |
| **High ceiling** | Composable primitives + bounded parameters; future tiers add depth without rewrites |
| **Wide walls** | Eight story templates (apartment, business, emergency, job, debt, home, career, recession) |

## Creator ladder context

Scenario Builder sits **before** Remix / Compose / Program on the creator path:

1. **Scenario Builder** (this doc) — guided drafts + local playtest  
2. Modify / Remix — fork approved scenarios  
3. Compose / Program / Professional — future  

## Reusable primitives

Scenarios are built from typed primitives (no scripts):

`Character` · `Income` · `Expense` · `Asset` · `Liability` · `Need` · `Goal` · `Relationship` · `Job` · `Business` · `Market` · `Contract` · `Institution` · `Economic Event` · `Probability` · `Time` · `Decision` · `Consequence`

Each primitive has:

- `id`, `kind`, `label`
- Bounded `data` keys per kind (unknown keys rejected)

Templates ship pre-wired primitive graphs; guided wizard edits parameters while preserving structure.

## Guided templates

| Template | Story |
|----------|-------|
| First Apartment | First paycheck + rent |
| Starting a Business | Side hustle runway |
| Family Emergency | Dependents + surprise costs |
| First Job | Learn budgeting |
| Debt Escape | High-interest payoff |
| Home Purchase | Down payment saving |
| Career Change | Transition tradeoffs |
| Economic Recession | Downturn survival |

**Blank canvas** unlocks after completing one guided playtest.

## Wizard flow

1. **Pick story** — guided template (blank locked until first completion)  
2. **Character** — name, dependents, goal  
3. **Money basics** — salary, housing, cash, debt, interest, economy  
4. **Expenses & events** — expense cards, difficulty, event scale  
5. **Review** — summary + validation  
6. **Playtest** — compiles to `budget-split` `VibeLevelPreview` (local only)

## Validation

Two layers:

1. **Schema** — Zod bounds on `ScenarioParameters` + primitive data keys  
2. **Simulation sanity** — housing ≤ salary, monthly net floor, debt vs cash, needs expense, dependents vs salary  

## Publication workflow

Scenarios cannot be submitted for public publishing until **all seven gates** pass:

| Gate | Check |
|------|-------|
| Schema | Draft compiles and parameters validate |
| Decisions reachable | Every decision has consequences |
| References | No broken primitive links or duplicate ids |
| Economic bounds | 12-month stress stays within supported limits |
| Playtest completed | Creator finished ≥1 test run |
| Content safety | No scripts, profanity, or spam patterns |
| Metadata | Title, description, character, icon, creator complete |

### Statuses

`DRAFT` → `VALIDATING` → `PLAYTEST_REQUIRED` (if only playtest missing) → `READY_FOR_REVIEW` (after manual submit) → `PUBLISHED` (manual publish only)

Also: `REJECTED`, `ARCHIVED`

Validation failures are stored in **human-readable** messages on the draft. **Publishing is never automatic** — creators must explicitly submit for review, then publish.

Module: `src/scenarioBuilder/workflow/`

UI: `ScenarioPublicationPanel` on the Review step

## Provenance and versioning

Every **published** scenario is an immutable version snapshot with:

`creatorId` · `creationId` · `versionId` · `parentVersionId` · `remixSourceId` · `remixCreatorId` · `createdAt` · `publishedAt` · `changeSummary` · `visibility` · `moderationStatus`

- Published versions are **append-only** — never mutated
- Editing calls `createEditDraftFromVersion()` → new draft, new publish → incremented `versionId`
- `recordScenarioPlay()` pins `versionId`; `resolveVersionForRun()` preserves historical runs
- Remix attribution carries forward across edits

Storage: `capital_scenario_versions_v1`, `capital_scenario_plays_v1` · Module: `src/scenarioBuilder/provenance/`

## Storage

- Key: `capital_scenario_builder_v1`
- Drafts only — no community gallery, no social publish

## Feature flag

```bash
VITE_SCENARIO_BUILDER=1
VITE_KILL_SCENARIO_BUILDER=1   # SRE kill switch
```

## Telemetry

- `scenario_builder_started`
- `scenario_builder_step`
- `scenario_builder_playtest`
- `scenario_builder_completed`
- `scenario_validation_run`
- `scenario_submitted_for_review`
- `scenario_published_manual`
- `scenario_rejected`
- `scenario_archived`

## Module layout

```
src/scenarioBuilder/
  types.ts          — drafts, primitives, wizard steps
  parameters.ts     — bounded ScenarioParameters (Remix-compatible shape)
  primitives.ts     — primitive factories + key validation
  templates.ts      — eight guided templates + blank canvas
  validation.ts     — draft + economics validation
  compile.ts        — draft → VibeLevel
  service.ts        — create, update, playtest
  store.ts          — local draft persistence
  flags.ts          — feature flag
  telemetry.ts
  workflow/         — publish gates, statuses, manual submit/publish
  provenance/       — immutable versions, play pins, remix lineage
```

UI: `src/islands/studio/ScenarioBuilderWizard.tsx`, `ScenarioPublicationPanel.tsx`

## Out of scope (this iteration)

- Automatic publishing or moderation backend  
- Arbitrary scripting or JSON editing  
- Full ledger/minigame simulation injection (playtest uses budget-split preview today)

## Trust & safety

Community scenario publishing requires human review before public discovery. See:

- [../trust-safety/THREAT_MODEL.md](../trust-safety/THREAT_MODEL.md)  
- [../trust-safety/MODERATION_CAPABILITIES.md](../trust-safety/MODERATION_CAPABILITIES.md)

**Known gap:** `publishScenarioManual()` currently sets `moderationStatus: "approved"` locally — must move to `pending` before any public launch.

## Future

When Remix Mode lands, `ScenarioParameters` aligns with `RemixParameters` for handoff: Builder → playtest → Remix/Modify → publish.
