# Phase 0 consumer inventory (final — Phase 6)

Phase 0 draft rows are **closed** in [form-anatomy-phase6-production-accounting.md](../form-anatomy-phase6-production-accounting.md). Every consumer is **migrated**, **already compliant**, or an **intentional exception** (**pending reviewer sign-off** on the exceptions table). Plan breadth rows (species, spells, equipment, character builder, monster lair/forms/traits/legendary) live under **Phase 0 plan consumers (breadth)** in that doc.

## Summary

| Bucket                    | Count / note                                                                                                             |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Migrated (infra + config) | All anatomy-relevant field/group/heading consumers in the plan table                                                     |
| Already compliant         | Most `kind: 'display'` peers                                                                                             |
| Intentional exception     | Host/persist/preview/transactional slots (non-visual or behavior-owned) — accounting doc (**pending reviewer sign-off**) |

## Control slots (anatomy-relevant) — final

| Identity                                                   | Disposition | Evidence                                                          |
| ---------------------------------------------------------- | ----------- | ----------------------------------------------------------------- |
| `_identityNameField`                                       | migrated    | Anatomy row + `FormField` presentation                            |
| `_omittedSpellComponent_*` (3)                             | migrated    | Inline control-slot presentation                                  |
| `_rechargeThreshold`                                       | migrated    | OD + presentation pipeline                                        |
| `_turnLimit`                                               | migrated    | **Retired** → `monsterActionTurnLimitField` / `onceUntilNextTurn` |
| `castingAbility` (shared-mechanics + legendary ×2)         | migrated    | Transactional; presentation via `FormField`                       |
| `_spellFrequencySelect` / `_spellFrequencyIncompleteLimit` | migrated    | Group + control slots                                             |
| `multiattackUseStepOptional`                               | migrated    | `true \| undefined` optional disclosure                           |
| `outsideWaterBreathToggle`                                 | migrated    | Transactional writes + presentation                               |
| `_challengeRatingZeroXp`                                   | migrated    | Slot kept for value map; inline + visibility participation        |
| Resolution selects (×4)                                    | migrated    | Transactional control slots                                       |
| `showProficiency()` ability-calculation                    | migrated    | Proficiency content slot + boolean OD migration                   |

Register “holdout” (slot until behavior matches) ≠ anatomy exception — presentation/participation still migrated unless native pattern (`compliant`).

## Gallery ↔ production mapping (high signal)

| Gallery group   | Production mirror                                | Phase 6 shot                                                            |
| --------------- | ------------------------------------------------ | ----------------------------------------------------------------------- |
| Headings        | Multiattack replacement OD, movement alternative | `monster-knight-multiattack-detail.png`, `monster-swarm-statistics.png` |
| Naming / arrays | Class primary abilities / hit die                | `class-barbarian-basics.png`                                            |
| Naming          | Monster identity sizes vs selects                | `monster-swarm-identity.png`                                            |
| Participation   | Turn limit presence, row participants            | Gallery (prod save row deferred)                                        |
| Messages        | CR derivedMeta                                   | `monster-swarm-statistics.png`                                          |
| Transitions     | Optional disclosure, derived meta toggles        | Gallery                                                                 |

Production measurements (session 2) remain historical; post-recovery verification uses gallery enforce + Phase 6 PNGs indexed in [`baselines/production/phase6/README.md`](baselines/production/phase6/README.md).
