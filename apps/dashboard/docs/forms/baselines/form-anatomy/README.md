# Form anatomy — production baselines

Dashboard-owned screenshots of representative form surfaces (comfortable density, 6px region gap). Captured against the live authoring UI; contract SSOT remains in `@rpg/ui` ([forms.md](../../../../../../packages/ui/docs/forms.md), [form-anatomy-consumers.md](../../../../../../packages/ui/docs/forms/form-anatomy-consumers.md)).

**Evidence commit:** The screenshots were captured against implementation commit `168aaacbec34c4f5033a87c3ccde80aef7e208aa` (PNG blobs may have been stored in a later commit that is not the tested revision).

**Origin:** dev proxy `http://localhost:8080`.

Reproduce:

```bash
pnpm dev   # proxy :8080
pnpm --filter @rpg/dashboard exec vitest run --config vitest.node.config.ts \
  src/features/content/monsters/lib/statistics/__tests__/form-anatomy-production-screenshots.browser.test.ts \
  --testTimeout=240000 --hookTimeout=120000
```

Requires root `.env.local` (`DEV_AGENT_*`) and agent `lastSelectedCampaignId`.

Harness scrolls each capture target into view, then screenshots the **active tab panel** (form column only — preview rail excluded).

| File                                    | Surface                                                                                  | Contract / gallery                                        |
| --------------------------------------- | ---------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| `class-barbarian-basics.png`            | Class Basics — primary abilities + hit die chips (scrolled to hit die)                   | Label band + chrome hoist (`naming-class-basics-columns`) |
| `monster-swarm-identity.png`            | Monster Identity — sizes chips vs selects                                                | Chip band (`naming-monster-identity-group`)               |
| `monster-swarm-statistics.png`          | Statistics — Movement speeds + alternative movement open group                           | `heading-field-action` + `messages-cr-derived-meta`       |
| `monster-knight-multiattack-detail.png` | Knight Multiattack — sequence editor (replacement OD → gallery when add control enabled) | Production sequence; OD → `heading-structural-action`     |

## Deferred captures (gallery substitutes)

| Surface                                  | Note                                               | Evidence instead                            |
| ---------------------------------------- | -------------------------------------------------- | ------------------------------------------- |
| Turn limit presence (copy-only)          | Swarm actions list has no Save row in this harness | Gallery `participation-turn-limit-presence` |
| Proficiency boolean OD                   | Same harness gap                                   | Gallery `participation-boolean-copy-open`   |
| `_challengeRatingZeroXp` inline checkbox | CR→0 select not stable in headless tab flow        | Gallery zero-XP / content-sized pilots      |

Pre-recovery regression PNGs (historical audit) live under [`packages/ui/docs/archive/form-anatomy-recovery-phase0/baselines-phase0/`](../../../../../../packages/ui/docs/archive/form-anatomy-recovery-phase0/baselines-phase0/).
