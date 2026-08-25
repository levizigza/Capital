# Educational Satisfaction — Capital analytics specification

**Date:** 2026-08-25  
**Code:** `src/islands/analytics/satisfaction/` · Settings → Analytics (operator view only)  
**North star:** Comprehension, causal reasoning, and voluntary mastery — **not** session length.

---

## Hard law

1. **Do not optimize primarily for session length.** Duration is a diagnostic input only. A short session with transfer + voluntary return beats a long idle session.
2. **Do not gamify learning with manipulative streaks.** No daily-login streak KPIs, streak badges tied to analytics, or “come back tomorrow” pressure loops.
3. **Keep analytics invisible to the player** unless they provide direct value (e.g. a Whisper reflection that helps the player think — never a leaderboard or streak counter).
4. **Tutorial completion and time-on-task are secondary** — same hierarchy as `LEARNING_TELEMETRY.md` (ITR remains king for transfer proof).

---

## What Educational Satisfaction measures

Educational Satisfaction (ES) is a **composite of behavioral proxies** for whether players *understand* financial tradeoffs and *choose* to deepen mastery — not whether they stayed online.

| Signal dimension | Question we answer | Primary events |
|------------------|-------------------|----------------|
| **Decision comprehension** | Did the player understand the tradeoff before committing? | `decision_presented`, `decision_comprehension_confirmed`, `decision_committed`, `decision_time` |
| **Causal understanding** | Does the player connect choice → consequence? | `consequence_displayed`, `causal_link_acknowledged` |
| **Replay after failure** | Do they retry to learn, not rage-quit? | `failure_occurred`, `retry_started`, `retry_successful`, `commons_replay` |
| **Alternate strategy testing** | Do they explore different paths? | `decision_changed`, `alternate_strategy_attempted`, `strategy_variant_selected` |
| **Scenario completion** | Do they finish what they start with intent? | `commons_play_start`, `commons_play_complete`, `scenario_builder_playtest` |
| **Voluntary return** | Do they come back without nag? | `return_session`, `voluntary_scenario_return`, `freeplay_entered` |
| **Sharing** | Do they share something they understood? | `commons_share` |
| **Discussion** | Do they react / discuss outcomes? | `commons_reaction` |
| **Remixing** | Do they build on others’ scenarios? | `commons_remix`, `scenario_builder_started` (remix lineage) |
| **Explaining reasoning** | Can they articulate *why*? | `reasoning_explained`, `reflection_completed` (future Whisper) |
| **Discovering better strategy** | Do they find a smarter path on replay? | `strategy_improvement_discovered`, `transfer_success` |

---

## Event taxonomy

### Canonical ES events (new)

| Event | Meaning | Emit when | Player-visible? |
|-------|---------|-----------|-----------------|
| `decision_comprehension_confirmed` | Player confirms they understand the tradeoff | Optional coach gate before irreversible Take — **only when it helps** | Only if coach asks |
| `causal_link_acknowledged` | Player links decision to felt outcome | After consequence beat when player acknowledges link (Whisper / one-tap confirm) | Optional Whisper only |
| `alternate_strategy_attempted` | Player tries a meaningfully different approach | Replay, remix, or second playthrough with different parameter path | No |
| `strategy_variant_selected` | Different `choiceId` on same decision surface | Revisit decision with new branch | No |
| `decision_changed` | Switches option before lock | Hover/select change before commit | No |
| `decision_time` | Dwell on decision surface | Present → commit; payload `dwellMs` | No |
| `voluntary_scenario_return` | Unprompted return to same scenario | Opens scenario again without quest/coach push | No |
| `reasoning_explained` | Player articulates reasoning | Whisper reflection submit or structured “why” prompt | Whisper UI only |
| `strategy_improvement_discovered` | Better outcome after exploring alternatives | Replay success with improved score / transfer proof | No |

### Existing events (reused — do not duplicate)

| Event | ES dimension |
|-------|----------------|
| `decision_presented` / `decision_committed` | Comprehension pipeline |
| `consequence_displayed` | Causal understanding |
| `failure_occurred` / `retry_started` / `retry_successful` | Failure replay |
| `transfer_success` | Strategy discovery + independent mastery |
| `return_session` / `freeplay_entered` | Voluntary return |
| `commons_play_complete` / `commons_replay` | Scenario completion + replay |
| `commons_share` / `commons_reaction` / `commons_remix` | Social learning |
| `scenario_builder_playtest` | Creator-side completion proxy |

### Explicitly excluded (never ship as ES success)

| Anti-pattern | Why |
|--------------|-----|
| Session duration as primary KPI | Rewards idle time and padding |
| Daily streak counters | Manipulative retention, not comprehension |
| Raw impression / click volume | Engagement bait without learning proof |
| Tutorial completion alone | Shell finish ≠ understanding |

---

## Payload contract

Reuse FTUE privacy rules (`SATISFACTION_PAYLOAD_ALLOWLIST` in code). Allowlisted keys only:

`sessionId`, `elapsedMs`, `screen`, `concept_id`, `scenarioId`, `versionId`, `creationId`, `choiceId`, `strategyId`, `dwellMs`, `via`, `surface`, `outcome`, `priorChoiceId`, `improved`, `voluntary`, `source`

No names, emails, dialogue bodies, or freeform text in analytics payloads. Structured `reasoningTag` enums only when `reasoning_explained` fires.

---

## Derived metrics

Computed in `analyzeEducationalSatisfaction()` from local `island_analytics_v1` events.

| Metric id | Definition | Role |
|-----------|------------|------|
| **`educational_satisfaction_index`** | Weighted composite of rates below — **excludes session duration** | **Primary ES KPI** |
| `decision_comprehension_rate` | Sessions with comprehension confirm ÷ sessions with `decision_presented` | Understand before commit |
| `causal_understanding_rate` | `causal_link_acknowledged` ÷ `consequence_displayed` | Links choice to outcome |
| `failure_replay_rate` | (`retry_started` + `commons_replay`) after failure ÷ `failure_occurred` | Learn from failure |
| `strategy_exploration_rate` | Sessions with alternate/strategy change ÷ sessions with decisions | Avoid single-path grinding |
| `scenario_completion_rate` | `commons_play_complete` ÷ `commons_play_start` | Finish with intent |
| `voluntary_return_rate` | Sessions with voluntary return signals ÷ returning sessions | Come back by choice |
| `social_learning_index` | Normalized blend of share + reaction + remix rates | Community depth |
| `reasoning_articulation_rate` | `reasoning_explained` ÷ decision sessions | Can say *why* |
| `strategy_discovery_rate` | `strategy_improvement_discovered` + `transfer_success` ÷ replay sessions | Finds better path |

### ESI weights (transparent, configurable in code)

| Component | Weight |
|-----------|--------|
| Decision comprehension | 15% |
| Causal understanding | 15% |
| Failure replay | 10% |
| Strategy exploration | 10% |
| Scenario completion | 10% |
| Voluntary return | 15% |
| Social learning | 10% |
| Reasoning articulation | 5% |
| Strategy discovery | 10% |

**Session duration is not in the index.** It appears in ENGAGEMENT diagnostics only.

### Secondary / diagnostic only

| Metric | Role |
|--------|------|
| `mean_session_duration_ms` | Diagnostic — never ES primary |
| `independent_transfer_rate` | King transfer KPI (from FTUE metrics) — orthogonal proof |
| `hint_dependency` | High = scaffolded, not satisfied autonomy |

---

## Dashboard & data model

### In-game (Settings → Analytics — operator / QA only)

- **Educational Satisfaction panel** — ESI + component rates (`AnalyticsExportView`)
- **Health dashboard LEARNING column** — adds ES headline metrics alongside ITR
- **Damage flag:** `HIGH DURATION / LOW SATISFACTION` — long sessions + weak ESI

### JSON export schema

```json
{
  "educationalSatisfaction": {
    "educational_satisfaction_index": 0.62,
    "decision_comprehension_rate": 0.71,
    "causal_understanding_rate": 0.55,
    "...": "..."
  }
}
```

### Data model types

- `EducationalSatisfactionSnapshot` — aggregate metrics (`satisfaction/metrics.ts`)
- `SatisfactionSignalDimension` — enum of eleven dimensions
- `SatisfactionEventName` — canonical ES event union

---

## Segments

Slice ESI by existing FTUE segments where available:

- `experience_mode` (new / experienced / returning)
- `ftue_version` / `experiment_variant`
- `concept_id` (per-principle satisfaction)
- `scenarioId` / `versionId` (Commons scenarios)

---

## Instrumentation phases

| Phase | Scope |
|-------|-------|
| **v1 (this doc + metrics)** | Compose from existing events + schema for new events |
| **v2** | Wire track helpers at decision / consequence / Commons surfaces |
| **v3** | Optional Whisper prompts for comprehension + reasoning (player value only) |

---

## Ship question

Does this change raise **Educational Satisfaction** or **Independent Transfer Rate** without:

- inflating session duration alone,
- adding streak pressure,
- or surfacing analytics the player did not ask for?

If yes only on duration or streaks — **do not ship as a learning win**.

---

## Related

- `docs/design/LEARNING_TELEMETRY.md` — FTUE events + ITR king KPI  
- `docs/design/HEALTH_DASHBOARD.md` — three-category health + damage flags  
- `docs/research/LEARNING_TRANSFER_FRAMEWORK.md` — IFTR per principle  
- `docs/design/REFLECTION_SYSTEM.md` — Whisper reasoning (future `reasoning_explained`)  
- `docs/architecture/CAPITAL_COMMONS.md` — Commons engagement events  
- `docs/ftue/FTUE_USABILITY_PROTOCOL.md` — human recall validation for ES proxies
