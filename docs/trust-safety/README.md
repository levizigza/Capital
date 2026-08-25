# Capital Trust & Safety

**Status:** Threat model + capability design — **no implementation yet**  
**Scope:** Community-created financial scenarios and adjacent social surfaces  
**Law:** No unrestricted DMs, global free chat, or voice communication.

Capital teaches money through **constrained scenarios**, not open social networks. Trust & safety architecture must preserve that shape: structured UGC, curated discovery, household-local social — never a general-purpose chat product.

---

## Documents

| Doc | Purpose |
|-----|---------|
| [THREAT_MODEL.md](./THREAT_MODEL.md) | **Start here** — actors, risks, attack scenarios, control gaps, roadmap |
| [MODERATION_CAPABILITIES.md](./MODERATION_CAPABILITIES.md) | BLOCK · MUTE · REPORT · review · visibility · age · rate limits · audit · appeals |
| [COMMUNITY_SURFACES.md](./COMMUNITY_SURFACES.md) | Per-surface audit (Scenario Builder, Commons, Vibe Studio, Family Room) |
| [RISK_REGISTER.md](./RISK_REGISTER.md) | Prioritized risk register with owners and mitigations |

---

## Related security docs

| Doc | Focus |
|-----|-------|
| [../security/threat-model.md](../security/threat-model.md) | XSS, encryption, wipe, RBAC |
| [../security/data-and-database.md](../security/data-and-database.md) | Future backend, audit log, COPPA delete |
| [../architecture/SCENARIO_BUILDER.md](../architecture/SCENARIO_BUILDER.md) | Publish gates + provenance |
| [../architecture/CAPITAL_COMMONS.md](../architecture/CAPITAL_COMMONS.md) | Discovery + engagement telemetry |
| [../ai/AI_GUIDE_GUARDRAILS.md](../ai/AI_GUIDE_GUARDRAILS.md) | AI content deny lists |

---

## Design principles

1. **Safety by architecture** — Limit real-time bilateral contact; no DMs, no global chat, no voice.
2. **Human review before public discovery** — Automated gates filter; staff (or trusted tier) approves Commons visibility.
3. **Financial literacy, not financial advice** — Block investment solicitation, predatory lending promotion, and guru impersonation patterns in UGC.
4. **Transparent moderation state** — `moderationStatus`, visibility, and appeals are first-class provenance fields.
5. **Age-appropriate permissions** — Publish, remix, share, and witness reactions gated by age tier + consent.
6. **Audit everything that affects others** — Moderation actions append-only; never silent shadow-ban without log.
7. **Local-first honesty** — Today’s prototype must not pretend server moderation exists; flags label local-only controls.

---

## Explicit non-goals

| Non-goal | Rationale |
|----------|-----------|
| Unrestricted direct messages | Grooming / harassment vector |
| Global free-text chat | Spam, hate, off-platform solicitation at scale |
| Voice communication | Hard to moderate; COPPA complexity |
| Engagement-maximizing “streak” moderation nudges | Manipulative retention ≠ safety |
| Crypto / real-money trading in UGC | Regulatory + scam surface |

---

## Current state (honest)

| Control | Maturity |
|---------|----------|
| Scenario publish gates (schema, economics, basic content safety) | **Prototype — strong** |
| Provenance + visibility + moderation status types | **Prototype — types exist** |
| Human content review | **Missing** — publish auto-sets `approved` |
| Report / block / mute | **Missing** (local hide only for Vibe levels) |
| Age-based publish permissions | **Missing** — compliance UI unwired |
| Server rate limiting | **Missing** |
| Moderation audit log | **Missing** |
| Appeals workflow | **Missing** |

See [THREAT_MODEL.md](./THREAT_MODEL.md) for full gap analysis and phased roadmap.
