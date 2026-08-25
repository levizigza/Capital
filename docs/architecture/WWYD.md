# What Would You Do?

Prototype async decision challenge — turn disagreement into gameplay, not argument.

## Goal

From an **eligible decision** in a completed Capital run, generate a challenge another player can answer before seeing what the original player chose.

## Challenge contents

| Field | Source |
|-------|--------|
| Situation | `DecisionEntry.action.eventTitle` |
| Options | Chosen label + recorded alternatives (shuffled) |
| Known information | `stateBefore` snapshot + run context |
| Original choice | Hidden until responder commits |
| Comparison | Recorded path only — no invented alt outcomes |

Capital **does not** label one option as morally or financially universal unless the underlying system logged that verdict. Comparison copy uses recorded `stateDiff`, explanations, and explicit notes when alternate paths were not simulated.

## Eligibility

Completed run (`success`, `completedAt`) with a decision entry where:

- `chosenLabel` is present
- At least **two distinct options** exist (chosen + alternatives)

Highest `impactScore` entry is preferred when auto-selecting.

## Flow

1. **Create** — `createOrGetWwydChallenge(timeline, entryIndex?)` on run complete (background) or from replay button
2. **Open** — overlay marks `openedAt`, fires `challenge_opened`
3. **Answer** — responder picks one option; original stays hidden until submit
4. **Reveal** — show both choices + neutral comparison
5. **Telemetry** — `choice_match` or `choice_divergence` based on alignment

## Telemetry

| Event | When |
|-------|------|
| `challenge_created` | New challenge persisted |
| `challenge_opened` | Overlay opened |
| `challenge_answered` | Responder commits |
| `choice_match` | Responder picked same option as original |
| `choice_divergence` | Responder picked a different option |

Payload includes `challengeId`, `decisionId`, `runId`, `timelineId`, `entryIndex`, `optionCount`.

## Feature flag

```bash
VITE_WWYD=1          # enable prototype
VITE_KILL_WWYD=1     # SRE kill switch
```

Helper: `wwydEnabled()`

## UI

- `WwydChallengeOverlay` — accessible radiogroup, two-phase choose → reveal
- **Replay modal** — “What Would You Do?” button on eligible decisions
- Auto-creates challenge on minigame complete when flag is on (does not auto-popup)

## Storage

- Key: `capital_wwyd_challenges_v1`
- Deduped by `decisionId`

## Module map

```
src/social/wwyd/
  eligibility.ts   # eligible decision mining
  generator.ts     # challenge assembly
  comparison.ts    # neutral outcome copy
  service.ts       # create / open / answer
  store.ts         # local persistence
  telemetry.ts
  flags.ts
```

## Tests

```bash
npm test -- src/social/wwyd/wwyd.test.ts
```

## Out of scope (prototype)

- Remote sync / multiplayer backend
- Simulated outcomes for paths not taken (unless consequence engine wired later)
- Popularity ranking or “correct answer” scoring

## Alternate Timeline (simulation fork)

WWYD compares **reads** without re-simulating. For true “what if I chose differently?” fork-and-continue, see `docs/simulation/ALTERNATE_TIMELINE.md`. Production fork is **blocked** until checkpoint + RNG infrastructure ships; use WWYD until then.
