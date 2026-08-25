# Run Story Cards

**Status:** Implemented (local-first; no social feed)  
**Code:** `src/social/stories/` · UI: `src/islands/views/RunStoryCardOverlay.tsx`  
**Companion:** [SOCIAL_OBJECT_SCHEMA.md](./SOCIAL_OBJECT_SCHEMA.md)

---

## Purpose

After **meaningful economic events**, Capital generates a compact **Run Story Card** — the first community primitive on the social object stack. Cards are **data-driven** from templates; UI components read `RunStoryCard` only.

**Non-goals:** social feed, comments, reactions graph, remote sync.

---

## Card schema

```typescript
RunStoryCard {
  id, templateId, kind
  runId, decisionId
  event, context, playerDecision
  immediateConsequence, longTermConsequence?
  affectedCharacters[], economicValues[]
  presentation { headline, teaser, revealTitle, kidLine }  // spoiler-safe
  share { title, description, textBlurb, organId? }
  createdAt, openedAt?, sharedAt?
}
```

### Spoiler-safe presentation

| Field | When shown | Content |
|-------|------------|---------|
| `headline` | Before reveal | Generic beat title |
| `teaser` | Before reveal | Hides outcome |
| `revealTitle` + body | After "Read what happened" | Full story |

Telemetry marks `spoilerSafe: true` on all story events.

---

## Data-driven templates

Templates live in `src/social/stories/templates.ts`:

| Template id | Kind | Typical trigger |
|-------------|------|-----------------|
| `story_paid_off_business_loan` | paid_off_business_loan | Liability removed / debt cleared |
| `story_lost_job` | lost_job | Salary income drop ≥ $4/mo |
| `story_bought_first_home` | bought_first_home | First major asset holding |
| `story_business_failed` | business_failed | Failed minigame run / new liability |
| `story_survived_expense` | survived_unexpected_expense | Large expense absorbed with buffer |
| `story_rent_over_buy` | chose_renting_over_buying | Rent/lease choice over buy alt |
| `story_recovered_bankruptcy` | recovered_from_bankruptcy | Harbor escape / CF ≥ target |
| `story_rejected_risky_investment` | rejected_risky_investment | Wait on deal in storm/tight weather |
| `story_grew_company` | grew_company | Business asset added (stand, booth, …) |
| `story_helped_character` | helped_character_financially | New plaque scar / homecoming |

Each template defines:

- `match(ctx)` — predicate on save delta / timeline entry
- `slots(ctx)` — values for `{{placeholder}}` copy
- `copy` — event, context, decisions, consequences, presentation, share metadata

Add new stories by **adding a template** — not by editing UI.

---

## Generation pipeline

```
Save delta (before → after)  ─┐
Minigame DecisionTimeline    ─┼→ tryGenerateRunStory*()
Board deal pass (ledger)     ─┘
        ↓
STORY_TEMPLATES_BY_PRIORITY (first match)
        ↓
RunStoryCard → local store → onRunStoryGenerated()
        ↓
RunStoryCardOverlay (optional UI)
```

Entry points:

- `trackConceptTransferEvents()` — every `updateSave`
- `onMinigameComplete()` — when `DecisionTimeline` exists
- `recordDealPass()` — ledger event for board Wait (feeds rejected-risky template)

---

## Persistence

| Key | Max cards |
|-----|-----------|
| `capital_run_stories_v1` | 40 |

Dedupe key: `templateId:runId:entryTimestamp`.

---

## Telemetry

| Event | When |
|-------|------|
| `story_generated` | Card created |
| `story_opened` | Player reveals spoiler-safe card |
| `story_shared` | Native share, download, or copy (`channel`) |

Payload includes `storyId`, `templateId`, `kind`, `runId`, `decisionId`.

---

## Share

- PNG: `buildRunStoryCardBlob()` / `shareRunStoryCard()`
- Plain text: `runStoryPlainText(card, revealed)`

---

## Tests

```bash
npm test -- src/social/stories/runStory.test.ts
npm test -- src/social/socialObject.test.ts
```

---

## Architectural decisions

| Decision | Rationale |
|----------|-----------|
| Templates separate from UI | Add stories without touching React |
| Spoiler-safe two-phase reveal | Shareable teasers without spoiling friends |
| Priority-ordered match | One card per beat; highest priority wins |
| Dedupe by run + template | Avoid spam on repeated save flushes |
| Listener → IslandsApp overlay | No feed; optional modal after meaningful beats |
| Ledger event on board Wait | Data-driven trigger for rejected-risky investment |

---

*Next: wire social object upsert on generate; family witness stamp on share.*
