# Phase 6 production screenshots

**Evidence commit:** `168aaacbec34c4f5033a87c3ccde80aef7e208aa` (`git rev-parse HEAD` at last refresh). **Working tree:** dirty — PNG/README/harness bytes may differ from `HEAD` until committed. **Indexed evidence tree** (orchestrate snapshot of paths below): `e1e8625b691d9f7a429662490143dd26b0aff162`.

**Pre-tree reference (dispatch):** `6055bcd1c3cbd9f8cf844f70036d4d9421d41696`.

**Density:** comfortable (full-page create/edit hosts at 6px region gap). **Origin:** dev proxy `http://localhost:8080`.

Reproduce:

```bash
pnpm dev   # proxy :8080
pnpm --filter @rpg/dashboard exec vitest run --config vitest.node.config.ts \
  src/features/content/monsters/lib/statistics/__tests__/phase6-form-anatomy-production-screenshots.browser.test.ts \
  --testTimeout=240000 --hookTimeout=120000
```

Requires root `.env.local` (`DEV_AGENT_*`) and agent `lastSelectedCampaignId`.

Harness scrolls each capture target into view, then screenshots the **active tab panel** (form column only — preview rail excluded) so labels match pixels.

| File                                    | Surface (what must be visible)                                                                                                               | Accounting                                                                |
| --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `class-barbarian-basics.png`            | Class Basics — **primary abilities + hit die** chips (left column, scrolled to hit die)                                                      | D4 band + chrome hoist (`naming-class-basics-columns`)                    |
| `monster-swarm-identity.png`            | Monster Identity — sizes chips vs selects                                                                                                    | D4 chip band (`naming-monster-identity-group`)                            |
| `monster-swarm-statistics.png`          | Statistics — **Movement** speeds + **alternative movement** open group (+ CR above fold may remain in preview rail only)                     | `heading-field-action` + `messages-cr-derived-meta`                       |
| `monster-knight-multiattack-detail.png` | Knight Multiattack — **sequence** editor (SRD Knight has no replacement block; harness opens replacement OD when the add control is enabled) | Production sequence; replacement OD → gallery `heading-structural-action` |

## Deferred captures (gallery substitutes — labels are evidence-only)

| Surface                                  | Blocker / note                                                            | Evidence instead                                                                                                 |
| ---------------------------------------- | ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Turn limit presence (copy-only, D3)      | Swarm actions list has no `Save` row in this harness                      | Gallery `participation-turn-limit-presence`; `monsterActionTurnLimitField`                                       |
| Proficiency boolean OD (empty band fix)  | Same harness gap — not a turn-limit save row                              | Gallery `participation-boolean-copy-open`; save-trait integration tests                                          |
| `_challengeRatingZeroXp` inline checkbox | CR→0 select option not stable in headless tab flow                        | Gallery `participation-control-slot-content-sized` / zero-XP pilot tests; inline `labelPosition` on monster form |
| Movement speeds inline-add crop only     | This shot is full-tab viewport after Movement scroll, not inline-add zoom | Phase 0 `deep-swarm-statistics.png` for inline-add crop                                                          |

Phase 0 production PNGs under `../` remain **pre-recovery regression** reference; Phase 6 shots document **post-recovery** layout on the same entities where captured.
