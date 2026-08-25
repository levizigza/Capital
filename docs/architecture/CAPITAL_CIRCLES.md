# Capital Circles

**Status:** v1 prototype — local-first small groups  
**Flag:** `VITE_CAPITAL_CIRCLES=1`  
**Kill:** `VITE_KILL_CAPITAL_CIRCLES=1`

Small social groups organized around playing and discussing Capital — **not** a chat product.

---

## Design principles

| Principle | v1 behavior |
|-----------|-------------|
| **Small groups** | Max 32 members; invite code + JSON export (local-first, like Family Room) |
| **Structured social** | Share scenarios/runs + enum reactions only |
| **No open chat** | No message threads, DMs, or free-text discussion |
| **No public discovery** | Circles are private; join via invite code or paste import |
| **No creator economy** | No tips, payouts, or monetized follower counts |
| **Role permissions** | Owner · Moderator · Member · Viewer |

Trust & safety alignment: [../trust-safety/THREAT_MODEL.md](../trust-safety/THREAT_MODEL.md)

---

## Circle kinds

| Kind | Example use |
|------|-------------|
| `friends` | Friend group play nights |
| `classroom` | Teacher-led class |
| `family` | Household (parallel to Family Room — Circles generalizes) |
| `entrepreneurship_club` | Startup club scenarios |
| `investing_club` | Paper-portfolio discussions |
| `creator_community` | Scenario creators sharing drafts |

---

## v1 scope (implemented)

| Feature | API |
|---------|-----|
| Create circle | `createCircle()` |
| Invite member | 6-char code + `exportCircleJson` / `importCircleJson` |
| Leave circle | `leaveCircle()` — owner must transfer ownership first |
| Role permissions | `roleHasPermission()`, `setMemberRole()`, `transferCircleOwnership()` |
| Share scenario | `shareScenarioToCircle()` — published `versionId` |
| Share play run | `sharePlayRunToCircle()` — pinned `playId` |
| Structured reactions | `addCircleReaction()` — enum only |

---

## Role permissions

| Permission | Owner | Moderator | Member | Viewer |
|------------|:-----:|:---------:|:------:|:------:|
| Invite | ✅ | ✅ | ❌ | ❌ |
| Remove member | ✅ | ✅* | ❌ | ❌ |
| Change roles | ✅ | ❌ | ❌ | ❌ |
| Transfer ownership | ✅ | ❌ | ❌ | ❌ |
| Share scenario/run | ✅ | ✅ | ✅ | ❌ |
| Structured react | ✅ | ✅ | ✅ | ❌ |
| Leave | ✅ | ✅ | ✅ | ✅ |

\* Moderator cannot remove owner or other moderators.

---

## Structured reactions

Enum only — replaces free-text discussion in v1:

`insightful` · `helpful` · `curious` · `caution` · `celebrate` · `learned_something`

One reaction per member per shared item (updates on change).

---

## Data model

```
CapitalCircle
  code, name, kind, createdAt, ownerId
  members[]     — id, name, role, joinedAt
  sharedItems[] — scenario_version | play_run
  reactions[]   — shareId, memberId, reaction enum
```

Storage (encrypted):

- `capital_circles_index_v1` — all circles on device  
- `capital_circles_active_v1` — active circle code  

Schema: `CapitalCircleSchema` in `src/security/schemas.ts`

---

## Module layout

```
src/circles/
  types.ts         — Circle, member, share, reaction types
  permissions.ts   — role matrix
  store.ts         — encrypted local persistence
  service.ts       — create, join, leave, share, react
  flags.ts         — feature flag + kill switch
  circles.test.ts
```

UI: `src/islands/circles/CapitalCirclesView.tsx`

---

## Future (not v1)

- Shared challenges (extend Family Room challenge model)
- Scenario collections per circle
- Group events (scheduled play sessions — calendar, not chat)
- Collaborative projects (multi-author scenario drafts)
- Server sync + real invite links (requires backend)
- Moderation/report per circle share

---

## Enable

```bash
VITE_CAPITAL_CIRCLES=1
```

Optional: publish scenarios via Scenario Builder to populate share picker.

---

## Related

- [SCENARIO_BUILDER.md](./SCENARIO_BUILDER.md) — scenario versions + play records  
- [CAPITAL_COMMONS.md](./CAPITAL_COMMONS.md) — public discovery (Circles is private)  
- [../trust-safety/MODERATION_CAPABILITIES.md](../trust-safety/MODERATION_CAPABILITIES.md)
