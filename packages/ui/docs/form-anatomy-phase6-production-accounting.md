# Form anatomy recovery — Phase 6 production accounting

Authoritative final dispositions for Phase 0 consumers after Phases 1–5. Contracts: D1–D6, `FormHeadingRow`, discriminated participation, spacing-edge owners, chrome outside `.ui-field`, CR `derivedMeta`, turn limit `optionalDisclosure` + `absentValue: undefined`.

**Evidence:** gallery geometry (non-zoom **0** failures @ `FORM_COMPOSITION_GEOMETRY_ENFORCE=1`), structural guards (Phase 5 inventory), production PNGs [`form-anatomy-phase0/baselines/production/phase6/`](form-anatomy-phase0/baselines/production/phase6/README.md).

Disposition legend:

- **migrated** — uses recovery contracts (cite module, gallery id, or test).
- **already compliant** — matched target before or without consumer edit (cite).
- **intentional exception** — deliberate non-migration; **requires reviewer sign-off**.

## High-signal production rows (plan table)

| Consumer                                                                                  | Disposition       | Evidence                                                                                                                                                                                                                                         |
| ----------------------------------------------------------------------------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Class `primaryAbilities` / `hitDie`                                                       | migrated          | D4 label band + chrome hoist — `class-basics-form-fields.ts`; gallery `naming-class-basics-columns`; Phase 6 `class-barbarian-basics.png` (scrolled to hit die)                                                                                  |
| Class suggested ability scores, spellcasting availability, starting equipment, subclasses | migrated          | `FormHeadingRow` via `FormSectionHeader` / fieldset shells (Phase 1)                                                                                                                                                                             |
| Monster identity sizes / type / alignment                                                 | migrated          | D4 chips; gallery `naming-monster-identity`; Phase 6 `monster-swarm-identity.png`                                                                                                                                                                |
| Monster CR select + XP/PB meta + `_challengeRatingZeroXp`                                 | migrated          | `derivedMeta: monsterChallengeRatingDerivedMeta()` on `challengeRating`; slot `visibility` + `labelPosition: 'inline'` in `monster-form-fields.tsx`; gallery `messages-cr-derived-meta`                                                          |
| Hit points `reserveSpace`                                                                 | migrated          | `FieldLayout` + `FieldsetDerivedMetaRegion` reservation contract; gallery `messages-reserve-space`                                                                                                                                               |
| Movement / alternative / speeds array                                                     | migrated          | `movementWithHoverGroup` / `content-movement-form-fields.ts`; gallery `heading-field-action`; Phase 6 `monster-swarm-statistics.png` (scrolled to Movement)                                                                                      |
| Multiattack sequence + action replacement OD                                              | migrated          | Sequence: `monster-multiattack-form-fields.tsx` steps array — Phase 6 `monster-knight-multiattack-detail.png` (Knight catalog row: sequence-only); replacement OD: gallery `heading-structural-action` + `participation-select-interactive-open` |
| Turn limit `onceUntilNextTurn`                                                            | migrated          | **Retired `_turnLimit` slot** — `monsterActionTurnLimitField()` boolean `optionalDisclosure` `openParticipation: 'copyOnly'`, `absentValue: undefined`; gallery `participation-turn-limit-presence`                                              |
| `_omittedSpellComponent_*`                                                                | migrated          | Control slots + `FormField` presentation resolution (inline); gallery checkbox slot pilot                                                                                                                                                        |
| Recharge / spell frequency / multiattack optional                                         | migrated          | `FormField` `labelPosition` / participation on control slots; phase 2 pilots                                                                                                                                                                     |
| Ability proficiency (`presenceCopy` removed)                                              | migrated          | Boolean renderer copy-only participation (no fake control); gallery proficiency pilot                                                                                                                                                            |
| Campaign settings `labelPosition: 'settings'`                                             | migrated          | Legitimate settings path; heading contract on `FormHeadingRow` where heading exists                                                                                                                                                              |
| Quick NPC editing lock                                                                    | migrated (nav)    | D5 — not an in-form `?tab=` exemption; lock provider unchanged                                                                                                                                                                                   |
| `kind: 'display'` peers (most)                                                            | already compliant | Display kind outside field anatomy message region                                                                                                                                                                                                |
| Campaign level-range / mechanics summaries                                                | migrated          | `kind: 'display'` replaces peer stack where applicable (`level-range-summary-display.lib.ts`, etc.)                                                                                                                                              |

## Phase 0 plan consumers (breadth)

Explicit rows for production surfaces called out in the recovery plan beyond the high-signal table above.

| Consumer                                                         | Disposition         | Evidence                                                                                                                                                          |
| ---------------------------------------------------------------- | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Species — trait rows (variants, acquisition, presets)            | migrated            | `species-trait-form-fields.ts`; `species-trait-save-mounted.integration.test.tsx`; structural groups + arrays via `FormItem[]`                                    |
| Species — culture & personal name components                     | migrated            | `species-culture-form-fields.ts`; `culturePersonalNameComponentsField` optional-disclosure group + config tests                                                   |
| Species — culture naming rules                                   | migrated            | `species-culture-form-schema.ts` + culture field modules; gallery optional-disclosure pattern (`transition-disclosure-*`) where mirrored                          |
| Spells — resolution control slots (method/proximity/application) | migrated            | `resolution-form-slots.ts` (`_resolutionMethodSelect`, …); register + `resolution-form-visibility.test.ts`                                                        |
| Spells — effects & outcomes arrays                               | migrated            | `resolution-form-slots.ts` + `resolution-effect-form-fields.ts`; `SpellResolutionOutcomes` content slot; graph boundary guards                                    |
| Equipment — tools `utilizes` array                               | migrated            | `tool-form-fields.ts` inline-add array; gallery `array-inline-add`; `array-field.test.tsx` utilize harness                                                        |
| Equipment — weapon stats (mode, damage, range)                   | migrated            | `weapon-form-fields.ts`; `damage-field-group` / `weapon-attack-range-form-fields.ts`; weapon form unit tests                                                      |
| Character builder — identity (`_identityNameField`, media)       | migrated            | `identity-form-fields.ts` control/content slots; `_identityNameField` row in control-slot table                                                                   |
| Character builder — abilities assignment slots                   | migrated            | `abilities-form-fields.ts` (`fixedScoresAssignment`, `manualAbilitiesAssignment`, draft/continue effect slots); `fixed-scores-assignment.stories.tsx`             |
| Monster — lair XP / use-count optional groups                    | migrated            | `monster-lair-form-fields.tsx`; Suggested XP via `derivedMeta` + below-control hint on mode select (not peer `display`); `monster-lair-form-fields.form.test.tsx` |
| Monster — creature forms & shape-shifting                        | migrated (headings) | `monster-forms-form-fields.ts` `FormHeadingRow` / disclosure on defined forms; confirm-gated `formsShapeShifting` → intentional exception (behavior)              |
| Monster — traits (grants, presets, availability)                 | migrated            | `monster-trait-form-fields.tsx`; persisted grant groups; trait field matrix tests                                                                                 |
| Monster — legendary actions (spell cast, components)             | migrated            | `monster-legendary-action-fields.tsx`; shared spell component / cast-at-level fields; optional disclosures on control slots                                       |

## Control-slot identities (Phase 0 inventory)

| Identity                                                   | Disposition | Evidence                                                                              |
| ---------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------- |
| `_identityNameField`                                       | migrated    | `FormField` presentation + anatomy row                                                |
| `_omittedSpellComponent_*` (×3)                            | migrated    | Inline presentation; register holdout ≠ anatomy exception                             |
| `_rechargeThreshold`                                       | migrated    | Field-scale OD + control slot presentation pipeline                                   |
| `_turnLimit`                                               | migrated    | **Removed from slot baseline** — native boolean field `onceUntilNextTurn`             |
| `castingAbility` (×3 patterns)                             | migrated    | Transactional slot; stacked presentation OK; confirm flows unchanged                  |
| `_spellFrequencySelect` / `_spellFrequencyIncompleteLimit` | migrated    | Group + control presentation                                                          |
| `multiattackUseStepOptional`                               | migrated    | `true \| undefined` via optional disclosure / binding                                 |
| `outsideWaterBreathToggle`                                 | migrated    | Transactional shared writes (register) + presentation path                            |
| `_challengeRatingZeroXp`                                   | migrated    | Value-mapping **slot retained**; anatomy: visibility + inline band (not peer display) |
| `_resolutionMethodSelect` (×4)                             | migrated    | Transactional; settings/stacked via `FormField` resolution                            |
| `showProficiency()` ability-calculation factory            | migrated    | `AbilityCalculationProficiencySlot` content slot; proficiency OD on save authoring    |

## Intentional exceptions (reviewer sign-off required)

**Pending reviewer sign-off** — the table below records proposed intentional exceptions only; no operator approval is attached to this evidence pack.

| Consumer                                                                                                    | Owner               | Justification                                                             |
| ----------------------------------------------------------------------------------------------------------- | ------------------- | ------------------------------------------------------------------------- |
| `ownedSlot` ×5 (`experiencePointsOverride`, saves, bonus/reaction/legendary hosts)                          | Monster form        | Registration / tab `errorPaths` only — non-visual host                    |
| `multiattackPersist`, draft sync, `_grantTypePersist`, `_effectId`, `_definition`, outcome gates            | Feature slots       | Persistence and draft lifecycle — not heading/participation geometry      |
| Action previews (`attackPreview`, `spellPreview`, …)                                                        | Monster actions     | Whole-form read model; `display` cannot express                           |
| Transactional confirm slots (`formsShapeShifting`, `_resolutionChangeConfirm`, `castingAbility` confirm, …) | Feature controllers | Confirm-gated writes — behavior contract, not anatomy                     |
| `formAvailability` factory                                                                                  | Content shells      | Product timing for empty-list disclosure (register **Presentation gaps**) |
| `omittedComponents` checkbox group UX                                                                       | Monster spells      | Product choice: checkbox group vs chips (register)                        |

## Retained deferrals (not Phase 6 blockers)

| Item                                                   | Gate                  |
| ------------------------------------------------------ | --------------------- |
| CSS-zoom gallery enforce (38 failures on zoom stories) | P1 retained           |
| Compact `CreateModalShell` production host             | P1 compact host       |
| Manual AT (VoiceOver / NVDA)                           | Final a11y acceptance |
