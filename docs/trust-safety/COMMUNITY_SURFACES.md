# Community Surfaces — Trust & Safety Audit

**Date:** 2026-08-25  
**Companion:** [THREAT_MODEL.md](./THREAT_MODEL.md)

Per-surface risk assessment for Capital’s community-adjacent features. Severity is **future public launch** unless noted.

---

## Summary matrix

| Surface | UGC | Social contact | Review | Report | Block | Age gate | Overall risk |
|---------|-----|----------------|--------|--------|-------|----------|--------------|
| Scenario Builder | ✅ | ❌ | ⚠️ self-approve | ❌ | ❌ | ❌ | **High** |
| Capital Commons | Read | Reactions only | ⚠️ filter only | ❌ | ❌ | ❌ | **High** |
| VibeCode Studio gallery | ✅ | ❌ | ❌ schema only | ⚠️ local hide | ❌ | ❌ | **High** |
| Family Room | Names | Household paste | ❌ | ❌ | ❌ | ❌ | **Medium** |
| Harbor share / plinth | Cards | Witness enum | ❌ | ❌ | ❌ | ❌ | **Low–Medium** |
| Remix lineage | Fork metadata | Attribution text | ⚠️ same as publish | ❌ | ❌ | ❌ | **Medium** |
| Party Board | ❌ | Game messages | ❌ | ❌ | ❌ | ❌ | **Low** |
| AI Guide (future) | ❌ | Coach text | Docs only | ❌ | N/A | ⚠️ | **Medium** |

---

## Scenario Builder

**Code:** `src/scenarioBuilder/` · `src/islands/studio/ScenarioBuilderWizard.tsx`

### What players can create

- Title, description, character name, icon, primitive labels  
- Bounded economic parameters (no scripts)  
- Remix forks with lineage metadata  

### Existing controls

| Control | Location |
|---------|----------|
| 7 publish gates | `workflow/checks.ts` |
| XSS / profanity patterns | `checkContentSafety` |
| Economic stress bounds | `checkEconomicBounds` |
| Manual publish only | `publishScenarioManual` |
| Provenance immutability | `provenance/` |

### Gaps

| Gap | Risk |
|-----|------|
| Auto `moderationStatus: "approved"` | False trust — Commons treats as vetted |
| No scam/misinformation/PII patterns | Financial harm narratives |
| No visibility picker on publish (hardcoded `public`) | Minor exposure |
| `ownerName` free text | Impersonation |
| No rate limit on publish | Spam |

### Required before public Commons

- Human review queue  
- `pending` default moderation status  
- Financial integrity + PII gates  
- Age-based visibility caps  
- REPORT on published scenario view  

---

## Capital Commons

**Code:** `src/commons/` · `CapitalCommonsView.tsx`

### What players see

- Curated collection shelves (transparent ranking)  
- Open / play / replay / share / reaction telemetry  

### Existing controls

| Control | Location |
|---------|----------|
| Only `public + approved` versions | `ranking/engine.ts` |
| No black-box recommendations | `collections.ts` |
| Engagement events (no free chat) | `telemetry.ts` |

### Gaps

| Gap | Risk |
|-----|------|
| Self-approved content qualifies | Scam scenarios in discovery |
| `commons_reaction` no abuse handling | Harassment via reaction spam |
| `commons_share` no link validation | Off-platform solicitation |
| No REPORT on scenario cards | No escalation path |
| Prototype label only | Players may ignore |

### Required

- Staff review before `approved`  
- REPORT + BLOCK on card menu  
- Rate limits on reaction/share  
- “Community content — not financial advice” disclaimer  

---

## VibeCode Studio community gallery

**Code:** `src/islands/studio/communityStorage.ts` · `VibeCodeStudio.tsx`

### What players can create

- Full `VibeLevel` JSON — **instant local publish**  
- Schema validation only (Zod)  

### Existing controls

| Control | Location |
|---------|----------|
| `VibeLevelSchema` | `levelSchema.ts` |
| Local hide | `hideCommunityLevel()` |
| Cap 50 levels | `saveCommunityLevel` |

### Gaps

| Gap | Risk |
|-----|------|
| No content safety gate | Any text in level fields |
| No moderation workflow | High-risk parallel to Scenario Builder |
| No provenance / creator id | Impersonation, no block target |
| Shown in Harbor gallery | Player-facing UGC without review |

### Required

- Unify with Scenario Builder gates **or** deprecate public gallery until review exists  
- Minimum: same `content_safety` patterns + hide → REPORT migration  

---

## Family Room

**Code:** `src/islands/familyRoom.ts`

### What players can create

- Room name, member names  
- Household challenges, witness reactions (enum)  
- Paste JSON import  

### Existing controls

| Control | Location |
|---------|----------|
| Local only — no server | Architecture rule |
| Zod schema + re-key on import | `security/schemas.ts` |
| `sanitizePlainText` on names | `familyRoom.ts` |
| Witness reactions capped enum | No free text |

### Gaps

| Gap | Risk |
|-----|------|
| Member names can harass | Bullying within imported room |
| Paste JSON social engineering | Malicious room payloads (mitigated by Zod) |
| No report/block across rooms | N/A until server — document household admin as resolver |

### Required

- Keep **no cross-household chat**  
- Host kick / remove member (local)  
- Name length limits + expanded sanitize  
- Clear “household admin resolves disputes” copy  

---

## Harbor share & witness stamps

**Code:** `HomeHubView.tsx` · share/plinth flows

### Risk

- Witness names free text in some flows — verify capped  
- Share cards could encode off-platform URLs if not allowlisted  

### Required

- Allowlist share card targets (Capital deep links only)  
- Witness: enum reactions only, no custom messages  

---

## Remix lineage

**Code:** `src/scenarioBuilder/provenance/`

### Risk

- Remix adds harmful text while retaining positive source attribution  
- Harassment “parody” scenarios targeting original creator  

### Required

- Remix review queue when derivative changes narrative fields  
- REPORT reason `harassment` on remix target  
- Optional: creator opt-out of remix (`remixPolicy: closed | open`)  

---

## Explicitly absent (by design)

| Feature | Status |
|---------|--------|
| Unrestricted DMs | **Not planned** |
| Global chat | **Not planned** |
| Voice | **Not planned** |
| Open comments | **Not planned** — if added, single-layer moderated feedback only |

---

## Related

- [MODERATION_CAPABILITIES.md](./MODERATION_CAPABILITIES.md)  
- [../architecture/CAPITAL_COMMONS.md](../architecture/CAPITAL_COMMONS.md)
