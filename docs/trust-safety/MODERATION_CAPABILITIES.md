# Moderation Capabilities — Design Specification

**Date:** 2026-08-25  
**Status:** Pre-implementation design  
**Prerequisite:** [THREAT_MODEL.md](./THREAT_MODEL.md)  
**Constraint:** No unrestricted DMs, global free chat, or voice.

This document defines **data models, behaviors, and audit requirements** for each trust & safety capability. Implementation is phased; types below are the contract target.

---

## Shared enums

```ts
type ModerationStatus = "pending" | "approved" | "rejected" | "removed" | "appealed";
type Visibility = "public" | "unlisted" | "private";
type AgeTier = "under_13" | "13_15" | "16_17" | "18_plus" | "unknown";

type ReportReason =
  | "harassment"
  | "grooming"
  | "scam"
  | "financial_misinformation"
  | "fake_guru"
  | "impersonation"
  | "spam"
  | "off_platform_solicitation"
  | "malicious_link"
  | "sexual_content"
  | "hateful_content"
  | "investment_solicitation"
  | "predatory_lending"
  | "personal_information"
  | "other";

type AuditAction =
  | "report_created"
  | "content_hidden"
  | "content_approved"
  | "content_rejected"
  | "content_removed"
  | "creator_blocked"
  | "creator_muted_by_user"
  | "appeal_submitted"
  | "appeal_granted"
  | "appeal_denied"
  | "rate_limit_triggered";
```

---

## BLOCK

**Purpose:** Prevent a **creator’s** content from reaching the blocking player. Stronger than MUTE — also stops remix notifications and staff-pick surfacing from that creator.

### Behavior

| Rule | Detail |
|------|--------|
| Scope | Per viewer ↔ creator pair |
| Effect | Hide all scenarios, remixes, reactions from blocked creator in discovery + play |
| Notification | **Do not** notify blocked creator (anti-harassment) |
| Reversible | Player can unblock in Settings → Safety |
| Server | Source of truth when backend exists; local cache for offline |

### Data model

```ts
type BlockRecord = {
  id: string;
  blockerPlayerId: string;
  blockedCreatorId: string;
  createdAt: string;
  source: "player" | "moderator"; // mod block is platform-wide
};
```

### UI touchpoints

- Scenario card → ⋮ → Block creator  
- Report flow → Block after submit (optional)  
- Settings → Safety → Blocked creators list  

### Audit

- `creator_blocked` with `blockerPlayerId`, `blockedCreatorId`, `source`  
- Moderator-initiated platform block logs `moderatorId`, `reasonCode`

---

## MUTE

**Purpose:** Personal feed filter — hide a creator without signaling a platform enforcement action.

### Behavior

| Rule | Detail |
|------|--------|
| vs BLOCK | Mute is quiet/filter; block is safety enforcement |
| Scope | Discovery collections, Commons tabs — not hard block of direct link unlisted URL |
| Creator notice | None |

### Data model

```ts
type MuteRecord = {
  id: string;
  playerId: string;
  mutedCreatorId: string;
  createdAt: string;
};
```

### Audit

- `creator_muted_by_user` — local-only acceptable in phase 1; no mod queue

---

## REPORT

**Purpose:** Structured intake for trust ops — **not** a public comment thread.

### Behavior

| Rule | Detail |
|------|--------|
| Targets | Scenario version, creator, remix, witness stamp (future) |
| Reasons | Fixed taxonomy (`ReportReason`) — no free-text body in analytics |
| Optional detail | Max 280 chars, PII-stripped, moderator-only |
| Rate limit | Max 10 reports / player / day; duplicate report same target collapsed |
| Auto-action | High-confidence CSAM/scam → auto-hide pending review |

### Data model

```ts
type ContentReport = {
  id: string;
  reporterPlayerId: string;
  targetType: "scenario_version" | "creator" | "remix" | "witness";
  targetId: string;
  versionId?: string;
  reason: ReportReason;
  detail?: string; // moderator-only storage
  status: "open" | "triaged" | "resolved" | "dismissed";
  createdAt: string;
  resolvedAt?: string;
  resolverId?: string;
};
```

### Player UX

- Invisible after submit — confirmation toast only (“Thanks — we’ll review”)  
- No public report counts  
- No gamified “trusted reporter” badges  

### Audit

- Every state transition appended to audit log  
- Export for regulatory requests (minimal PII)

---

## CONTENT REVIEW

**Purpose:** Human (or trusted-tier) decision before public discovery.

### Workflow

```
DRAFT → gates pass → submit → moderationStatus: pending
  → reviewer approve → approved + visible per visibility
  → reviewer reject → rejected + creator reason
  → post-approve report → removed
```

### Queues

| Queue | Contents |
|-------|----------|
| **New publish** | First-time public scenarios |
| **Remix** | Derivatives when remix policy requires review |
| **Escalation** | REPORT count ≥ threshold or auto-flag |
| **Educational Picks** | Optional second review for curriculum shelf |

### Reviewer UI (internal)

- Scenario playtest embed  
- Provenance chain + remix source  
- Automated gate failures / pattern hits  
- Approve / Reject / Escalate + reason code  

### Fix required today

`publishScenarioManual()` must set `moderationStatus: "pending"`, not `"approved"`, until reviewer API exists.

---

## VISIBILITY CONTROLS

**Purpose:** Creator chooses reach; platform enforces caps by age.

| Visibility | Discovery | Link share | Commons collections |
|------------|-----------|------------|---------------------|
| `private` | Owner + playtest only | No | Never |
| `unlisted` | No browse | Yes with versionId | Never |
| `public` | After `approved` | Yes | Eligible |

### Age overrides

| Tier | Max visibility |
|------|----------------|
| under_13 | `private` only |
| 13_15 | `private` or `unlisted` with parent consent |
| 16_17 | `unlisted`; `public` with consent + review |
| 18_plus | All (subject to review) |

---

## AGE-BASED PERMISSIONS

**Purpose:** COPPA-aligned capability matrix — not cosmetic.

```ts
type AgePermissionMatrix = {
  tier: AgeTier;
  canPublishPublic: boolean;
  canPublishUnlisted: boolean;
  canRemixPublic: boolean;
  canShareOffPlatform: boolean;
  canWitnessReact: boolean;
  canReport: boolean;
  requiresParentConsent: boolean;
};
```

| Action | under_13 | 13_15 | 16_17 | 18+ |
|--------|----------|-------|-------|-----|
| Play Commons | ✅ | ✅ | ✅ | ✅ |
| Publish private draft | ✅ | ✅ | ✅ | ✅ |
| Publish public | ❌ | ❌* | ⚠️* | ✅ |
| Remix | ❌ | ⚠️ | ✅ | ✅ |
| Share card | ❌ | ⚠️ | ✅ | ✅ |
| Report | ⚠️** | ✅ | ✅ | ✅ |

\* With verified parent consent + review  
\** Report allowed but no free-text detail; caregiver may co-submit

Wire to `pipeda-compliance.ts` + Islands boot when implementing.

---

## RATE LIMITING

**Purpose:** Slow spam, report abuse, and publish floods.

| Action | Suggested limit | Window |
|--------|-----------------|--------|
| Publish submit | 3 | 24h per creator |
| Remix publish | 5 | 24h |
| Report | 10 | 24h per reporter |
| Reaction (commons) | 60 | 1h |
| Share | 20 | 24h |
| Family Room invite create | 5 | 24h |

### Implementation notes

- **Server-enforced** when backend exists — client limits are bypassable  
- Return `429` + `retryAfterMs`  
- Audit `rate_limit_triggered`  
- Never rate-limit **reading** or **single-player play** — only social write paths  

---

## AUDIT LOGGING

**Purpose:** Append-only record for moderation, appeals, and compliance.

```ts
type ModerationAuditEntry = {
  id: string;
  ts: string;
  action: AuditAction;
  actorId: string; // player or moderator service account
  actorRole: "player" | "moderator" | "system";
  targetType: string;
  targetId: string;
  reasonCode?: string;
  metadata?: Record<string, string>; // allowlisted keys only
  previousStatus?: ModerationStatus;
  newStatus?: ModerationStatus;
};
```

### Rules

- **Append-only** — no deletes; PIPEDA delete anonymizes actor id, retains action record  
- Retention: 2 years minimum for mod actions  
- Separate from player-facing analytics (`island_analytics_v1`)  
- Storage key (future): `capital_moderation_audit_v1` (server DB table in production)

---

## MODERATION STATUS

**Purpose:** First-class provenance field — already in `ScenarioPublishedVersion`.

### Lifecycle

```
pending ──approve──► approved
    │                    │
    reject               report / mod action
    ▼                    ▼
 rejected              removed
    │                    │
    └──appeal──► appealed ──► approved | rejected
```

### Discovery rule (Commons)

```ts
visibility === "public" && moderationStatus === "approved"
```

Never treat `READY_FOR_REVIEW` workflow status as equivalent to moderated approval.

---

## APPEALS

**Purpose:** Fair process when content is rejected or removed.

### Behavior

| Rule | Detail |
|------|--------|
| Who | Original `creatorId` only |
| Window | 14 days from rejection/removal |
| Submissions | 1 appeal per version; 280 char reason |
| Outcome | Human re-review — not automated overturn |
| Status | Sets `moderationStatus: "appealed"` then final state |

```ts
type ModerationAppeal = {
  id: string;
  versionId: string;
  creatorId: string;
  reason: string;
  status: "open" | "granted" | "denied";
  submittedAt: string;
  resolvedAt?: string;
  resolverId?: string;
  resolverNote?: string; // creator-visible
};
```

### Audit

- `appeal_submitted`, `appeal_granted`, `appeal_denied` with resolver id

---

## Communication constraints (repeated)

| Allowed | Blocked |
|---------|---------|
| Structured witness reactions (enum) | Free-text player chat |
| Scenario title/description (reviewed UGC) | DM threads |
| Remix attribution lines | Voice channels |
| Share cards (allowlisted deep links) | Arbitrary URL paste in UGC |
| Family Room household names (Zod + sanitize) | Cross-household messaging |

---

## Implementation order

1. Fix `pending` moderation on publish + UI honesty labels  
2. Extend `content_safety` + financial integrity patterns  
3. Local REPORT/BLOCK/MUTE (export for staff)  
4. Backend report + audit + review queue  
5. Age permissions + rate limits server-side  
6. Appeals + verified creators  

---

## Related

- [THREAT_MODEL.md](./THREAT_MODEL.md)  
- [COMMUNITY_SURFACES.md](./COMMUNITY_SURFACES.md)  
- [../architecture/SCENARIO_BUILDER.md](../architecture/SCENARIO_BUILDER.md)
