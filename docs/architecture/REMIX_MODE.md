# Capital Remix Mode

First step on the **creator ladder** — constrained scenario remixing without arbitrary scripting.

## Creator ladder

| Tier | Status |
|------|--------|
| **Modify** | Shipped |
| **Remix** | Shipped |
| Compose | Future |
| Program | Future |
| Professional Creator | Future |

## What players can change

Bounded parameters only (Zod-validated):

| Parameter | Bounds (default) |
|-----------|------------------|
| Salary | 10–250 (40) |
| Housing cost | 0–180 (25) |
| Interest rate (APR %) | 0–36 (8) |
| Starting cash | 0–500 (50) |
| Debt | 0–500 (0) |
| Dependents | 0–6 (0) |
| Economic environment | boom · normal · recession |
| Event probability scale | 0.25–2.0 |
| Character goal | 6 enumerated goals |
| Selected expenses | 1–12 items, bounded amounts |
| Scenario difficulty | easy · normal · hard |

**Not allowed:** scripts, unknown keys, free-form code, arbitrary JSON blobs.

## Required remix metadata

Every remix/modify record retains:

- `originalScenarioId`
- `originalCreatorId`
- `remixDepth`
- `version`
- `changedParameters`

Display: **"Remixed from [Scenario] by [Creator]."**

## Operations

| Mode | Who | Result |
|------|-----|--------|
| **Modify** | Owner | Same scenario id, `version++`, updated parameters |
| **Remix** | Any player | New scenario id, `remixDepth++`, duplicated level |

Only **approved** scenarios can be remixed. Publishing marks a community level approved; built-in starters ship pre-approved.

## Validation

`validateRemixParameters()` enforces:

- Schema bounds (Zod)
- Housing ≤ salary
- Monthly costs not impossibly negative vs salary
- Debt vs starting cash sanity
- At least one needs expense
- Dependents vs salary floor
- Rejection of unknown parameter keys

## Storage

- Key: `capital_remix_scenarios_v1`
- Social objects: scenario envelope via `publishRemixScenarioToSocial()`
- Playable payload: `VibeLevel` in `financequest_community_levels_v1`

## Feature flag

```bash
VITE_REMIX_MODE=1
VITE_KILL_REMIX=1   # SRE kill switch
```

Helper: `remixModeEnabled()`

## UI

- **VibeCode Studio** — Remix Mode tab, parameter panel, community Remix/Modify buttons
- **RemixAttributionBanner** — required lineage display

## Telemetry

- `remix_created`
- `remix_modified`

## Module map

```
src/social/remix/
  parameters.ts   # bounds + defaults
  schema.ts       # Zod
  validation.ts   # simulation sanity checks
  service.ts      # modifyScenario / remixScenario
  store.ts        # local persistence
  starters.ts     # approved Capital starters
  publish.ts      # social object wiring
```

## Tests

```bash
npm test -- src/social/remix/remix.test.ts
```

## Out of scope (this iteration)

- Compose / Program / Professional tiers
- Arbitrary scripting or custom event code
- Remote sync / marketplace moderation backend
