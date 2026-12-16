# Form anatomy — production baselines

Dashboard-owned screenshots of representative form surfaces (comfortable density, 6px region gap). Captured against the live authoring UI; contract SSOT remains in `@rpg/ui` ([forms.md](../../../../../../packages/ui/docs/forms.md), [form-anatomy-consumers.md](../../../../../../packages/ui/docs/form-anatomy-consumers.md)).

**Evidence:** PNGs in this folder were regenerated with the harness below against the dev proxy on the operator machine (uncommitted implementation revision when captured).

**Origin:** dev proxy `http://127.0.0.1:8080` (or `FORM_VALIDATION_PROXY_ORIGIN`).

Reproduce:

```bash
pnpm dev   # proxy :8080
pnpm --filter @rpg/dashboard exec vitest run --config vitest.node.config.ts \
  src/features/content/monsters/lib/statistics/__tests__/form-anatomy-production-screenshots.browser.test.ts \
  --testTimeout=240000 --hookTimeout=120000
```

Requires root `.env.local` (`DEV_AGENT_*`) and agent `lastSelectedCampaignId`.

Harness scrolls each capture target into view, then screenshots the **active tab panel** (form column only — preview rail excluded).

| File                                        | Surface                                                                            | Contract / gallery                                        |
| ------------------------------------------- | ---------------------------------------------------------------------------------- | --------------------------------------------------------- |
| `class-barbarian-basics.png`                | Class Basics — primary abilities + hit die chips (scrolled to hit die)             | Label band + chrome hoist (`naming-class-basics-columns`) |
| `monster-swarm-identity.png`                | Monster Identity — sizes chips vs selects                                          | Chip band (`naming-monster-identity-group`)               |
| `monster-swarm-statistics.png`              | Statistics — Movement speeds + alternative movement open group                     | `heading-field-action` + `messages-cr-derived-meta`       |
| `monster-swarm-cr-zero-xp-slot.png`         | Statistics — Challenge `CR 0` with inline **Awards 0 XP** checkbox mounted         | `messages-cr-derived-meta` + `_challengeRatingZeroXp`     |
| `monster-knight-multiattack-detail.png`     | Knight Multiattack — sequence editor                                               | Production sequence; structural heading row               |
| `monster-hell-hound-action-replacement.png` | Hell Hound Multiattack — **Action replacement** optional disclosure open           | `heading-structural-action`                               |
| `monster-hell-hound-save-proficiency.png`   | Hell Hound Fire Breath (save) — proficiency bonus boolean OD open (copy-only)      | `participation-boolean-copy-open`                         |
| `monster-lich-disrupt-life-turn-limit.png`  | Lich Disrupt Life (legendary save, `onceUntilNextTurn: true`) — turn limit OD open | `participation-turn-limit-presence`                       |

Pre-recovery regression PNGs (historical audit) live under [`packages/ui/docs/archive/form-anatomy-recovery-phase0/baselines-phase0/`](../../../../../../packages/ui/docs/archive/form-anatomy-recovery-phase0/baselines-phase0/).
