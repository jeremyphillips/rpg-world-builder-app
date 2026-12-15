# Phase 0 consumer inventory

Condensed from `.tmp/phase0-consumer-inventory.md` and plan **Consumer inventory** (session 3, 2026-12-15). Full row-level enumeration lives in investigation artifacts; disposition is provisional until Phase 6.

**Infra** — shared FieldLayout / heading / chrome / participation fix auto-corrects.  
**Config** — consumer config or slot must change.  
**Both** — shared fix plus consumer change.

## Control slots (anatomy-relevant)

| Identity                                                                                                                            | Infra/config | Disposition | Notes                                              |
| ----------------------------------------------------------------------------------------------------------------------------------- | ------------ | ----------- | -------------------------------------------------- |
| `_identityNameField`                                                                                                                | both         | migrate     | anatomy row                                        |
| `_omittedSpellComponent_*` (3)                                                                                                      | both         | migrate\*   | presentation; register holdout ≠ anatomy exception |
| `_rechargeThreshold`                                                                                                                | config       | migrate     | field-scale OD                                     |
| `_turnLimit`                                                                                                                        | both         | migrate     | → copy-only presence D3                            |
| `castingAbility` (shared-mechanics + legendary ×2)                                                                                  | config       | migrate     | transactional; stacked presentation OK             |
| `_spellFrequencySelect` / `_spellFrequencyIncompleteLimit`                                                                          | both         | migrate     |                                                    |
| `multiattackUseStepOptional`                                                                                                        | both         | migrate     | `true\|undefined`                                  |
| `outsideWaterBreathToggle`                                                                                                          | both         | migrate     |                                                    |
| `_challengeRatingZeroXp`                                                                                                            | both         | migrate     | empty band = null render + shell still mounted     |
| `_resolutionMethodSelect` / `_resolutionApplicationPatternSelect` / `_resolutionSelectionModeSelect` / `_resolutionProximitySelect` | config       | migrate     |                                                    |
| `showProficiency()` ability-calculation                                                                                             | both         | migrate     | factory                                            |

\*Register “exception/holdout” means keep as slot until behavior matches; anatomy still migrates presentation/participation.

## Non-slot / headings / display / derived meta

- Display peers: mostly **compliant** for slot retirement; **CR peer display** remains **migrate** (→ derivedMeta per plan).
- OD / `headingScale` / presence frames: enumerated in plan; gallery twins mirror production movement alternative, multiattack replacement, class basics, monster identity, proficiency, turn limit, CR zero XP, hit points.
- **Navigation / tab dirty state:** Subclass edits survive `?tab=` (TabbedForm keeps panels mounted). No D5 exemption for lost subclass dirty signal.

## Gallery ↔ production mapping (high signal)

| Gallery group | Production mirror                                               |
| ------------- | --------------------------------------------------------------- |
| Headings      | Multiattack replacement, movement alternative, collapsible lair |
| Arrays        | Class primary abilities / hit die columns (`chromeInsideRoot`)  |
| Naming        | Monster identity sizes vs selects                               |
| Participation | Row participants, turn limit presence                           |
| Messages      | CR derived meta + peer display, validation                      |
| Transitions   | Optional disclosure, error clear, derived meta toggles          |

Production deep measurements: plan **Production measurements (session 2)**; screenshots indexed under `baselines/production/`.
