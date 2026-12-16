# Form anatomy — consumer dispositions

Authoritative dispositions for production form surfaces against the shared heading, participation, and spacing contracts (`FormHeadingRow`, discriminated region participation, spacing-edge owners, chrome outside `.ui-field`, CR `derivedMeta`, turn limit `optionalDisclosure` + `absentValue: undefined`).

**Evidence:** gallery geometry (non-zoom **0** failures @ `FORM_COMPOSITION_GEOMETRY_ENFORCE=1`), structural guards ([`form-anatomy-regression-inventory.ts`](../../src/storybook/form-anatomy-regression-inventory.ts)), production PNGs [`apps/dashboard/docs/forms/baselines/form-anatomy/`](../../../../apps/dashboard/docs/forms/baselines/form-anatomy/README.md). See also [Composition geometry regression](../forms.md#composition-geometry-regression).

Disposition legend:

- **migrated** — uses the anatomy contracts (cite module, gallery id, or test).
- **already compliant** — matched target before or without consumer edit (cite).
- **intentional exception** — deliberate non-migration; operator-approved.

## High-signal production rows

| Consumer                                                                                  | Disposition       | Evidence                                                                                                                                                                          |
| ----------------------------------------------------------------------------------------- | ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Class `primaryAbilities` / `hitDie`                                                       | migrated          | Label band + chrome hoist — `class-basics-form-fields.ts`; gallery `naming-class-basics-columns`; `class-barbarian-basics.png`                                                    |
| Class suggested ability scores, spellcasting availability, starting equipment, subclasses | migrated          | `FormHeadingRow` via `FormSectionHeader` / fieldset shells                                                                                                                        |
| Monster identity sizes / type / alignment                                                 | migrated          | Chips band; gallery `naming-monster-identity`; `monster-swarm-identity.png`                                                                                                       |
| Monster CR select + XP/PB meta + `_challengeRatingZeroXp`                                 | migrated          | `derivedMeta: monsterChallengeRatingDerivedMeta()` on `challengeRating`; slot `visibility` + `labelPosition: 'inline'`; gallery `messages-cr-derived-meta`                        |
| Hit points `reserveSpace`                                                                 | migrated          | `FieldLayout` + `FieldsetDerivedMetaRegion` reservation; gallery `messages-reserve-space`                                                                                         |
| Movement / alternative / speeds array                                                     | migrated          | `content-movement-form-fields.ts`; gallery `heading-field-action`; `monster-swarm-statistics.png`                                                                                 |
| Multiattack sequence + action replacement OD                                              | migrated          | `monster-multiattack-form-fields.tsx`; `monster-knight-multiattack-detail.png`; OD → gallery `heading-structural-action`                                                          |
| Turn limit `onceUntilNextTurn`                                                            | migrated          | **Retired `_turnLimit` slot** — `monsterActionTurnLimitField()` boolean OD `openParticipation: 'copyOnly'`, `absentValue: undefined`; gallery `participation-turn-limit-presence` |
| `_omittedSpellComponent_*`                                                                | migrated          | Control slots + `FormField` presentation (inline)                                                                                                                                 |
| Recharge / spell frequency / multiattack optional                                         | migrated          | `FormField` `labelPosition` / participation on control slots                                                                                                                      |
| Ability proficiency (`presenceCopy` removed)                                              | migrated          | Boolean renderer copy-only participation (no fake control)                                                                                                                        |
| Campaign settings `labelPosition: 'settings'`                                             | migrated          | Legitimate settings path; heading contract where heading exists                                                                                                                   |
| Quick NPC editing lock                                                                    | migrated (nav)    | Not an in-form `?tab=` exemption; lock provider unchanged                                                                                                                         |
| `kind: 'display'` peers (most)                                                            | already compliant | Display kind outside field anatomy message region                                                                                                                                 |
| Campaign level-range / mechanics summaries                                                | migrated          | `kind: 'display'` replaces peer stack where applicable                                                                                                                            |

## Additional production surfaces

| Consumer                                              | Disposition         | Evidence                                                                                                              |
| ----------------------------------------------------- | ------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Species — trait rows (variants, acquisition, presets) | migrated            | `species-trait-form-fields.ts`; structural groups + arrays via `FormItem[]`                                           |
| Species — culture & personal name components          | migrated            | `species-culture-form-fields.ts`; optional-disclosure group + config tests                                            |
| Species — culture naming rules                        | migrated            | Culture field modules; gallery optional-disclosure pattern where mirrored                                             |
| Spells — resolution control slots                     | migrated            | `resolution-form-slots.ts`; register + visibility tests                                                               |
| Spells — effects & outcomes arrays                    | migrated            | Resolution effect fields; `SpellResolutionOutcomes` content slot                                                      |
| Equipment — tools `utilizes` array                    | migrated            | `tool-form-fields.ts` inline-add; gallery `array-inline-add`                                                          |
| Equipment — weapon stats                              | migrated            | `weapon-form-fields.ts`; damage / range groups                                                                        |
| Character builder — identity / abilities slots        | migrated            | `identity-form-fields.ts`, `abilities-form-fields.ts`                                                                 |
| Monster — lair XP / use-count optional groups         | migrated            | Suggested XP via `derivedMeta` + below-control hint on mode select (not peer `display`)                               |
| Monster — creature forms & shape-shifting             | migrated (headings) | `FormHeadingRow` / disclosure on defined forms; confirm-gated `formsShapeShifting` → intentional exception (behavior) |
| Monster — traits / legendary actions                  | migrated            | Trait and legendary field modules; optional disclosures on control slots                                              |

## Control-slot identities

| Identity                                                   | Disposition | Evidence                                                            |
| ---------------------------------------------------------- | ----------- | ------------------------------------------------------------------- |
| `_identityNameField`                                       | migrated    | `FormField` presentation + anatomy row                              |
| `_omittedSpellComponent_*` (×3)                            | migrated    | Inline presentation; register holdout ≠ anatomy exception           |
| `_rechargeThreshold`                                       | migrated    | Field-scale OD + control slot presentation pipeline                 |
| `_turnLimit`                                               | migrated    | **Removed from slot baseline** — native boolean `onceUntilNextTurn` |
| `castingAbility` (×3 patterns)                             | migrated    | Transactional slot; stacked presentation OK                         |
| `_spellFrequencySelect` / `_spellFrequencyIncompleteLimit` | migrated    | Group + control presentation                                        |
| `multiattackUseStepOptional`                               | migrated    | `true \| undefined` via optional disclosure / binding               |
| `outsideWaterBreathToggle`                                 | migrated    | Transactional shared writes + presentation path                     |
| `_challengeRatingZeroXp`                                   | migrated    | Value-mapping **slot retained**; visibility + inline band           |
| `_resolutionMethodSelect` (×4)                             | migrated    | Transactional; settings/stacked via `FormField` resolution          |
| `showProficiency()` ability-calculation factory            | migrated    | Content slot; proficiency OD on save authoring                      |

## Intentional exceptions (operator-approved)

**Approved 2026-12-16.** These remain outside form-anatomy migration on purpose.

| Consumer                                                                                                    | Owner               | Justification                                                        |
| ----------------------------------------------------------------------------------------------------------- | ------------------- | -------------------------------------------------------------------- |
| `ownedSlot` ×5 (`experiencePointsOverride`, saves, bonus/reaction/legendary hosts)                          | Monster form        | Registration / tab `errorPaths` only — non-visual host               |
| `multiattackPersist`, draft sync, `_grantTypePersist`, `_effectId`, `_definition`, outcome gates            | Feature slots       | Persistence and draft lifecycle — not heading/participation geometry |
| Action previews (`attackPreview`, `spellPreview`, …)                                                        | Monster actions     | Whole-form read model; `display` cannot express                      |
| Transactional confirm slots (`formsShapeShifting`, `_resolutionChangeConfirm`, `castingAbility` confirm, …) | Feature controllers | Confirm-gated writes — behavior contract, not anatomy                |
| `formAvailability` factory                                                                                  | Content shells      | Product timing for empty-list disclosure                             |
| `omittedComponents` checkbox group UX                                                                       | Monster spells      | Product choice: checkbox group vs chips                              |

## Standing limitations (not anatomy blockers)

| Item                                         | Notes                        |
| -------------------------------------------- | ---------------------------- |
| CSS-zoom gallery enforce                     | Deferred — see geometry docs |
| Compact `CreateModalShell` production host   | Gallery compact substitutes  |
| Manual AT (VoiceOver / NVDA / Label-in-Name) | Outstanding a11y acceptance  |
