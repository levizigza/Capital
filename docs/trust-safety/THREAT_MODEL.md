# Trust & Safety Threat Model — Capital

**Date:** 2026-08-25  
**Author role:** Trust-and-safety architect  
**Status:** Pre-implementation — design authority for community UGC  
**Audience:** Engineering, product, moderation ops, legal/compliance

---

## 1. Executive summary

Capital will expose **community-created financial scenarios** through structured creation tools (Scenario Builder, remix) and curated discovery (Capital Commons). Players are often minors learning money basics. UGC in this domain attracts scams, misinformation, predatory lending narratives, and impersonation of financial authorities — not only generic toxicity.

**This threat model exists before implementation** of server-side moderation. It defines what must be built, what must never be built, and how today’s local-first prototype must not create false trust.

**Hard product constraint:** No unrestricted DMs, global free chat, or voice communication. Social contact stays **structured** (witness reactions, share cards, remix attribution) or **household-local** (Family Room paste codes).

---

## 2. Scope

### In scope

| Surface | UGC type |
|---------|----------|
| Scenario Builder | Economic scenario drafts → published versions |
| Capital Commons | Public discovery, share, reaction, remix signals |
| VibeCode Studio | Community level gallery (legacy path) |
| Family Room | Household names, challenges, witness reactions |
| Harbor share / plinth | Share cards, witness stamps (local) |
| Remix lineage | Attribution + fork metadata |
| Future: comments on scenarios | Structured, rate-limited, no threads-as-chat |

### Out of scope (explicit non-goals)

- Unrestricted player-to-player DMs  
- Global lobby / island chat  
- Voice channels or live audio  
- Real-money wallets, brokerage, or crypto trading  
- Open URL fields in player-visible UGC (links only via allowlisted embed patterns)

### Trust boundaries

```
┌─────────────────────────────────────────────────────────────┐
│  Player device (local-first today)                          │
│  ┌─────────────┐  ┌──────────────┐  ┌─────────────────────┐ │
│  │ Scenario    │  │ Commons      │  │ Family Room (local) │ │
│  │ Builder UGC │→ │ discovery    │  │ paste JSON          │ │
│  └──────┬──────┘  └──────┬───────┘  └──────────┬──────────┘ │
│         │                 │                      │            │
└─────────┼─────────────────┼──────────────────────┼────────────┘
          │                 │                      │
          ▼                 ▼                      ▼
┌─────────────────────────────────────────────────────────────┐
│  Future: Capital API (auth, validation, moderation queue)   │
│  - Content review service                                   │
│  - Report intake + audit log                                │
│  - Block/mute graph                                         │
│  - Rate limiter                                             │
└─────────────────────────────────────────────────────────────┘
          │
          ▼
┌─────────────────────────────────────────────────────────────┐
│  Moderator / trust ops (human review, appeals)              │
└─────────────────────────────────────────────────────────────┘
```

---

## 3. Assets & impact

| Asset | If compromised |
|-------|----------------|
| **Minor player safety** | Grooming, exposure to sexual/hateful content, psychological harm |
| **Financial cognition** | Misinformation, scam narratives, predatory lending normalization |
| **Platform trust** | Fake gurus, impersonation of Capital staff or regulators |
| **Creator reputation** | Impersonation, harassment via remix/forged attribution |
| **Household privacy** | PII in UGC (phone, address, school name) leaked via scenarios or Family Room |
| **Moderation integrity** | Audit log tampering, biased appeals, shadow bans without record |
| **Regulatory posture** | COPPA/PIPEDA violations if under-13 data collected without consent |

**Impact scale:** Financial misinformation aimed at teens can cause real-world monetary harm; grooming and sexual content are **critical** severity regardless of dollar loss.

---

## 4. Threat actors

| Actor | Motivation | Typical tactic |
|-------|------------|----------------|
| **Scam promoter** | Lead gen, crypto/investment fraud | “Guaranteed returns” scenarios, off-platform links |
| **Fake guru** | Authority impersonation, course sales | Copy Capital voice, fake “official” scenarios |
| **Predatory lender** | Normalize harmful products | Payday loan / BNPL glorification scenarios |
| **Harasser** | Target individual | Remix to mock, forged witness names, spam reactions |
| **Groomer** | Build private relationship | Solicit move to DMs elsewhere via hidden text in UGC |
| **Spammer** | SEO / flood discovery | Mass publish, keyword stuffing, duplicate scenarios |
| **Troll / hate group** | Disruption | Slurs, dehumanization in scenario text |
| **Malicious link poster** | Phishing, malware | javascript: URLs, pasted domains in descriptions |
| **Impersonator** | Reputation attack | `creatorId` spoofing, fake staff picks |
| **Insider / compromised mod** | Abuse power | Approve harmful content, deny appeals |
| **Curious minor** | Unintentional harm | Posts own phone number, school, family conflict details |

---

## 5. Risk taxonomy (requested categories)

### 5.1 Harassment

**Risk:** Targeted abuse via scenario content (mocking a classmate’s name), witness stamp spam, or remix defamation.

**Current controls:** Basic profanity regex in Scenario Builder `content_safety` gate; local hide for Vibe levels only.

**Gap:** No report, block, or creator mute. Remix can fork anyone’s public scenario with attribution but harmful derivative text.

**Future controls:** REPORT, BLOCK, MUTE, content review on remix queue, rate limits on publish/remix.

---

### 5.2 Grooming

**Risk:** Adult builds trust through scenarios / witness reactions, steers child off-platform (“add me on …”).

**Current controls:** No DMs (by architecture). Family Room is household-local paste.

**Gap:** UGC text fields not scanned for contact solicitation patterns. No age-gated publish. Witness names unmoderated.

**Future controls:** Content safety patterns for contact handles, off-platform solicitation, age-based permissions (under-13 cannot publish public), REPORT escalation to trust ops.

**Explicit non-goal:** Never add unrestricted DMs to “solve” reporting — that expands grooming surface.

---

### 5.3 Scams

**Risk:** Scenarios teach “send money here”, fake giveaways, advance-fee fraud, crypto doubling.

**Current controls:** Economic bounds gate; no script tags; limited profanity filter.

**Gap:** No financial scam pattern library (guaranteed returns, wire transfer urgency, recovery scams).

**Future controls:** `checkFinancialIntegrity()` gate, human review for Commons, REPORT reason `scam`, audit log on takedown.

---

### 5.4 Financial misinformation

**Risk:** False claims (“credit cards are free money”, “taxes optional”, “all debt is bad/good unconditionally”).

**Current controls:** Educational scenario templates with bounded parameters; simulation sanity checks.

**Gap:** Creator can still author misleading **narrative text** outside simulation bounds. No literacy review tier.

**Future controls:** Misinformation classifiers + staff review for Educational Picks collection; disclaimer on UGC vs curriculum content.

---

### 5.5 Fake gurus

**Risk:** Scenario titled “Official Capital Masterclass — double your money” with guru persona.

**Current controls:** None specific.

**Gap:** No verified creator badge; `ownerName` is free text; staff picks are local seed only.

**Future controls:** Verified creator program, impersonation REPORT type, block patterns on “official”, “certified”, “guaranteed profit” in titles.

---

### 5.6 Impersonation

**Risk:** Spoof `creatorId`, Capital staff, teachers, celebrities, regulators (SEC, CRA, IRS).

**Current controls:** `creatorId` assigned at draft creation (local).

**Gap:** No server-side identity binding; remix attribution can imply false endorsement.

**Future controls:** Auth-bound `creatorId`, verified badges, moderation review when title contains staff/regulator tokens.

---

### 5.7 Spam

**Risk:** Flood Commons with duplicate scenarios, SEO titles, empty playtests.

**Current controls:** Publish gates require playtest; max items per collection in Commons ranking.

**Gap:** No per-account publish rate limit; self-approve to public.

**Future controls:** RATE LIMITING on publish/remix/report; duplicate hash detection; cooldown for new accounts.

---

### 5.8 Off-platform solicitation

**Risk:** “Join my Discord/Telegram/WhatsApp for signals” in description or primitive labels.

**Current controls:** Partial — no link fields in schema, but plain text can contain handles.

**Gap:** No solicitation pattern scan.

**Future controls:** Block lists for social platforms, email, phone regex; REPORT reason `off_platform_solicitation`; strip on publish.

---

### 5.9 Malicious links

**Risk:** Phishing URLs, `javascript:`, data URIs in text fields.

**Current controls:** `content_safety` blocks `<script>`, `javascript:`, `<iframe>`.

**Gap:** Plain `https://evil.com` still allowed in description; Vibe Studio bypasses gate entirely.

**Future controls:** URL allowlist (Capital domains only) or strip all URLs from public UGC; link preview disabled.

---

### 5.10 Sexual content

**Risk:** Sexual narrative in scenario text, inappropriate character names.

**Current controls:** Minimal profanity list only.

**Gap:** No CSAM hash matching (requires backend vendor); no sexual content taxonomy.

**Future controls:** ML classifiers + mandatory human review for public; zero-tolerance REPORT path; NCMEC workflow when backend exists.

---

### 5.11 Hateful content

**Risk:** Slurs, dehumanization, hate symbols in scenario text.

**Current controls:** Two profanity patterns.

**Gap:** No hate speech lexicon; no protected-class harassment detection.

**Future controls:** Expanded block lists, human review, REPORT reason `hate`; appeals with audit trail.

---

### 5.12 Real-money investment solicitation

**Risk:** “Buy this stock/crypto now”, broker affiliate funnels, securities advice.

**Current controls:** Simulation uses fictional pouch coins only.

**Gap:** Narrative can still solicit real investments.

**Future controls:** Financial integrity gate blocking ticker symbols, “invest now”, ROI guarantees; age gate 18+ for any invest-themed templates in public Commons.

---

### 5.13 Predatory lending promotion

**Risk:** Payday loans, rent-to-own, BNPL as hero path, loan shark glorification.

**Current controls:** Economic bounds on stress simulation.

**Gap:** Narrative can praise predatory products.

**Future controls:** Deny-list primitive labels + review queue flag for lending keywords; Educational Picks exclude predatory framing.

---

### 5.14 User-generated personal information (PII)

**Risk:** Player embeds real names, addresses, phone, school, SIN/SSN in scenarios or Family Room.

**Current controls:** `GameModerator` PII patterns exist but **unused**; Family Room `sanitizePlainText`.

**Gap:** Scenario Builder does not scan for PII; exported JSON share spreads PII offline.

**Future controls:** PII scan at publish; warn/block; visibility `private` default for minors; erase via storage registry wipe.

---

## 6. Attack scenarios (STRIDE-lite)

| ID | Scenario | STRIDE | Severity | Likelihood (future public Commons) |
|----|----------|--------|----------|-------------------------------------|
| AS-01 | Creator publishes “10x crypto” scenario to Commons | Spoofing / Tampering | **Critical** | High |
| AS-02 | Remix adds slurs to victim’s scenario lineage | Repudiation / Tampering | **High** | Medium |
| AS-03 | Spam 500 scenarios to bury Educational Picks | Denial of service | Medium | High |
| AS-04 | Groomer hides “DM me @handle” in consequence text | Information disclosure | **Critical** | Medium |
| AS-05 | Fake “Capital Staff Pick” scenario phishes parents | Spoofing | **Critical** | Medium |
| AS-06 | Child publishes scenario with full home address | Information disclosure | **High** | Medium |
| AS-07 | Harasser fills witness stamps with victim’s name | Tampering | Medium | Medium |
| AS-08 | Moderator approves harmful content without log | Repudiation | **High** | Low (insider) |
| AS-09 | Vibe Studio level with XSS in title (if rendered unsafely) | Elevation | **High** | Low (React text mitigates) |
| AS-10 | Appeals denied with no record; creator banned silently | Repudiation | Medium | Medium |

---

## 7. Current control assessment

| Control area | Status | Evidence |
|--------------|--------|----------|
| Publish workflow gates | ⚠️ Partial | 7 gates in `workflow/checks.ts` |
| Content safety patterns | ⚠️ Minimal | XSS + 2 profanity regexes |
| Human moderation | ❌ Missing | `publishScenarioManual` sets `moderationStatus: "approved"` |
| Commons discovery filter | ⚠️ Types only | Requires `approved` — but self-granted |
| Report / block / mute | ❌ Missing | `hideCommunityLevel()` local only |
| Age permissions | ❌ Unwired | `pipeda-compliance.ts` not in Islands boot |
| Rate limiting | ❌ Client stub | `gameModeration.ts` unused |
| Audit logging | ❌ Missing | No moderation event store |
| Appeals | ❌ Missing | `rejectScenario` local only |
| No DMs / chat / voice | ✅ By design | No chat subsystem |
| Encryption / wipe | ✅ | `src/security/` |
| Import validation | ✅ | Zod + safe JSON for Family Room |

**Critical honesty:** Scenario Builder docs say “no public publishing backend” while code path marks content `approved` and Commons reads `public + approved`. This is a **trust gap** — players may believe content is staff-vetted when it is not.

---

## 8. Required capabilities (summary)

Full design: [MODERATION_CAPABILITIES.md](./MODERATION_CAPABILITIES.md)

| Capability | Purpose |
|------------|---------|
| **BLOCK** | Stop a creator’s scenarios + remixes from appearing for the blocker |
| **MUTE** | Hide a creator from feeds without notifying them (personal filter) |
| **REPORT** | Flag content/creator with structured reason + optional context |
| **CONTENT REVIEW** | Human queue before `moderationStatus: approved` on public discovery |
| **VISIBILITY CONTROLS** | `public` / `unlisted` / `private` enforced at API |
| **AGE-BASED PERMISSIONS** | Publish, remix, share gating by age tier + consent |
| **RATE LIMITING** | Publish, remix, report, reaction throttles |
| **AUDIT LOGGING** | Append-only log for mod actions, reports, appeals |
| **MODERATION STATUS** | `pending` → `approved` / `rejected` / `removed` lifecycle |
| **APPEALS** | Creator challenges rejection/removal with human re-review |

---

## 9. Mitigation roadmap (phased)

### Phase 0 — Honest prototype (now)

- Label Commons “prototype — community content not staff-reviewed”
- Change publish to `moderationStatus: "pending"` until review ships (code fix)
- Extend `content_safety` with scam/solicitation/PII patterns (client gate)
- Wire unused `GameModerator` patterns or consolidate into workflow checks
- Document local-only limits in UI

### Phase 1 — Client trust UX (no backend)

- REPORT → local queue export for playtests / staff dogfood
- BLOCK/MUTE → local hide lists (like `hideCommunityLevel`)
- Visibility selector on publish (default `private` for minors)

### Phase 2 — Backend MVP

- Auth-bound `creatorId`
- Report intake API + audit log
- Moderator queue: approve/reject/remove
- Rate limits on publish/remix/report
- CSAM vendor hook (PhotoDNA or equivalent)

### Phase 3 — Operations

- Appeals workflow
- Verified creators
- Educational Picks human curation
- Trust & safety runbook + on-call

---

## 10. Security & compliance cross-links

| Requirement | Trust & safety mapping |
|-------------|------------------------|
| COPPA | Under-13: no public publish; parent consent before account |
| PIPEDA | Report/audit logs contain minimal PII; hard delete path |
| No financial advice | Disclaimers + block investment solicitation patterns |
| Iconic path freeze | No new social islands; deepen existing surfaces safely |

---

## 11. Open questions

1. **Remix policy:** Allow remix of any public scenario, or require opt-in?
2. **Witness reactions:** Keep capped enum (`cheer`/`caution`/`curious`) — no free text?
3. **Comments:** If added, threaded or single-layer scenario feedback only?
4. **Staff picks:** Server-signed list vs local config?
5. **Regional law:** Quebec French moderation, EU DSA reporting obligations when EU users exist?

---

## 12. Sign-off criteria (before public launch)

- [ ] No public scenario reaches Commons without human `approved`
- [ ] REPORT + audit log operational
- [ ] BLOCK/MUTE available to all players
- [ ] Age-based publish matrix enforced server-side
- [ ] Rate limits on publish/remix/report
- [ ] Appeals path documented and tested
- [ ] Financial misinformation + scam pattern gates documented and tested
- [ ] No unrestricted DMs, global chat, or voice in product scope review
- [ ] Trust copy audited — no false “staff reviewed” implications

---

## Related

- [MODERATION_CAPABILITIES.md](./MODERATION_CAPABILITIES.md)  
- [COMMUNITY_SURFACES.md](./COMMUNITY_SURFACES.md)  
- [RISK_REGISTER.md](./RISK_REGISTER.md)  
- [../security/threat-model.md](../security/threat-model.md)
