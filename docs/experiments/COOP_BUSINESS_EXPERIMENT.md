# Co-op Business Experiment

Isolated prototype for **2–4 pass-and-play humans** operating one fictional business with asymmetric roles. This experiment is **not integrated into Harbor, HomeHub, or the main Capital loop** until data shows that another human materially improves the experience.

## Hypothesis

When Finance, Operations, Marketing, and People each see **partial briefings**, players must talk to assemble the full picture before voting. We measure whether that collaboration produces better outcomes and higher **desire to play again** than solo play would.

## Roles

| Role | Sees |
|------|------|
| Finance | Margins, runway, cost models |
| Operations | Capacity, SLA, fulfillment limits |
| Marketing | Demand, NPS, brand positioning |
| People | Morale, hiring, team burnout |

With fewer than four players, roles are combined so all four lenses are still covered across the group.

## Session flow

1. **Setup** — player count (2–4) and names.
2. **Private briefing** — each player reads role-specific intel alone; pass the device.
3. **Communication prompt** — talk out loud; share headlines (no in-game chat or voice).
4. **Private vote** — each player picks an option without seeing others' votes.
5. **Reveal** — show outcome, disagreement, decision time.
6. **Debrief** — business score + **desire to play again** (1–5).

Three decisions: launch pricing, support model, online channel. No single role briefings contain enough information to pick optimally alone.

## Launch (dev / QA only)

```bash
VITE_COOP_BUSINESS_EXPERIMENT=1 npm run dev
```

Open with URL query:

```
?experiment=coop-business
```

Kill switch: `VITE_KILL_COOP_BUSINESS_EXPERIMENT=1` or SRE `coopBusinessExperiment`.

There is **no** Harbor signpost, Arcade tile, or HomeHub entry — intentional isolation.

## Measured metrics

| Metric | Source |
|--------|--------|
| `communication_prompts_triggered` | Post-briefing prompt + disagreement follow-up |
| `decision_disagreement_count` | Rounds where votes split |
| `avg_decision_time_ms` | Briefing start → vote resolution |
| `role_contribution` | Roles whose preferred option matched the winning pick |
| `business_outcome_score` | Weighted cash, morale, brand, runway (0–1) |
| `desire_to_play_again` | Player rating 1–5 at debrief |

Telemetry persists locally under `capital_coop_business_experiment_v1`. Export JSON from the debrief screen for analysis.

## Integration gate

Ship to main game **only if**:

- Co-op sessions show higher `desire_to_play_again` vs solo baseline (TBD benchmark), **and**
- Disagreement rounds correlate with communication prompts and better business outcomes, **and**
- Playtesters report that another human was necessary—not optional—for good decisions.

Until then, keep behind `VITE_COOP_BUSINESS_EXPERIMENT` + URL gate.

## Code

```
src/experiments/coopBusiness/
  types.ts
  roles.ts
  decisions.ts
  session.ts
  telemetry.ts
  flags.ts
  CoopBusinessExperimentView.tsx
  coopBusiness.test.ts
```

## Constraints

- **No fake multiplayer backend** — pass-and-play on one device (aligns with iconic path freeze).
- **No chat UI** — verbal coordination only; prompts are measured, not mediated.
- **No map expansion** — experiment does not add islands or outer archipelago content.
