# Trust & Safety Risk Register

**Date:** 2026-08-25  
**Living document** — update when controls ship or surfaces change.

Priority: **P0** = block public community launch · **P1** = before beta · **P2** = before scale

| ID | Risk | Category | Sev | L | Priority | Current control | Target mitigation | Owner |
|----|------|----------|-----|---|----------|-----------------|-------------------|-------|
| R-01 | Self-approved scenarios in Commons | Misinformation / scam | Critical | High | **P0** | Auto `approved` on publish | `pending` + human review | Engineering |
| R-02 | Vibe Studio instant publish | Spam / XSS / hate | High | High | **P0** | Zod schema only | Unify gates or disable public gallery | Engineering |
| R-03 | Investment solicitation in UGC | Scam / regulatory | Critical | Med | **P0** | None | Financial integrity gate + review | Trust + Eng |
| R-04 | Grooming via off-platform handles in text | Grooming | Critical | Med | **P0** | No DMs | Solicitation pattern scan + REPORT | Trust + Eng |
| R-05 | No REPORT path | Harassment | High | High | **P0** | Local hide (Vibe) | REPORT API + reasons taxonomy | Engineering |
| R-06 | No BLOCK/MUTE | Harassment | High | High | **P1** | None | Player safety settings | Engineering |
| R-07 | PII in scenario text | Privacy / COPPA | High | Med | **P1** | Unused `GameModerator` | PII scan at publish | Engineering |
| R-08 | Fake guru / staff impersonation | Impersonation | High | Med | **P1** | None | Verified creators + title patterns | Product |
| R-09 | Predatory lending glorification | Misinformation | High | Med | **P1** | Economic bounds (sim only) | Narrative deny list + review | Trust |
| R-10 | Remix harassment | Harassment | Med | Med | **P1** | Lineage metadata | Remix review queue | Engineering |
| R-11 | Reaction/share spam | Spam | Med | High | **P1** | None | Rate limiting | Engineering |
| R-12 | Under-13 public publish | COPPA | Critical | Med | **P0** | Unwired consent UI | Age permission matrix | Compliance |
| R-13 | No moderation audit log | Ops / legal | High | Med | **P1** | None | Append-only audit store | Engineering |
| R-14 | No appeals | Fairness | Med | Low | **P2** | Local reject only | Appeals workflow | Product |
| R-15 | False “staff reviewed” UX | Trust | Med | High | **P0** | “Prototype” badge partial | Honest labeling + pending state | Product |
| R-16 | CSAM in UGC | Sexual content | Critical | Low | **P0** | None | Vendor hash scan at backend | Trust + Legal |
| R-17 | Hate speech in scenarios | Hateful content | High | Med | **P1** | 2 profanity regex | Hate lexicon + human review | Trust |
| R-18 | Malicious URLs in description | Malicious links | High | Med | **P1** | Partial XSS patterns | URL strip / allowlist | Engineering |
| R-19 | Family Room name bullying | Harassment | Med | Med | **P2** | sanitizePlainText | Host remove + length limits | Product |
| R-20 | Moderator insider abuse | Repudiation | High | Low | **P2** | N/A | Audit log + dual control | Ops |

**Severity (Sev):** Critical / High / Medium / Low  
**Likelihood (L):** High / Med / Low — at future public Commons launch

---

## P0 launch blockers (checklist)

- [ ] R-01, R-02, R-03, R-04, R-05, R-12, R-15, R-16 addressed or explicitly deferred with legal sign-off

---

## Related

- [THREAT_MODEL.md](./THREAT_MODEL.md)  
- [MODERATION_CAPABILITIES.md](./MODERATION_CAPABILITIES.md)
