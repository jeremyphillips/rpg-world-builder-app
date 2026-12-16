# Action architecture

**Normative policy** for monster action placement, preset acquisition, save
attachments, and mechanical identity. Catalog counts and SRD inventory notes live
in [creature-trait-inventory.md](./creature-trait-inventory.md) and
[srd-action-inventory.md](./srd-action-inventory.md) — those files do not override
rules here. Cross-cutting export and dependency discipline →
[structure.md](./structure.md) and [../../docs/architecture-ssot.md](../../docs/architecture-ssot.md).

Authoring and display only. There is no encounter resolver, turn order, or live
attack roll. Shared math is limited to modifiers, save DC, dice averages, and
stat-block sentences.

Pattern-level SRD inventory (natural forms, Pounce, Swallow, legendary saves) → [srd-action-inventory.md](./srd-action-inventory.md).

## Layers

| Layer           | Home                            | Owns                                                                                                                                                                                                               |
| --------------- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Primitives      | `rpg/primitives/`               | Rolls, area geometry, limited use                                                                                                                                                                                  |
| Closed sets     | `rpg/vocab/resolution/`         | Selection modes, target kinds, proximity, outcomes, application amounts, method kinds                                                                                                                              |
| Envelope        | `rpg/content/lib/resolution/`   | `effectResolutionSchema` — selection, method (`saving-throw` \| `automatic`), damage/healing/temporary hit points, outcomes                                                                                        |
| Spell adapter   | `rpg/content/spell/resolution/` | Spell attack methods, projectile pattern, progression. `spellResolutionSchema` spreads the envelope                                                                                                                |
| Monster actions | `rpg/content/monster/action/`   | Kind union, section eligibility, `dcSource`, multiattack steps, `action-reference`, reaction `parry`, bonus `leap`, `teleport`, and `take-actions`, optional `familyId` / `recognizedPresetId`, and natural `form` |
| Stat block      | `rpg/runtime/monster/`          | Attack lines, save, multiattack, action reference, parry, leap, teleport, and take-actions sentences                                                                                                               |

Save DC is `abilitySaveDc` in `rpg/runtime/creature/ability/spell-dc.ts` (8 + proficiency
bonus + ability modifier). Area sentences for stat blocks use
`formatAreaGeometry(area, 'stat-block')`.

## Monster action kinds

`weapon`, `natural-weapon`, `attack`, `save`, `multiattack`, `shape-shift`, `special`,
`spell`, `action-reference`, `parry`, `leap`, `teleport`, and `take-actions`.
Which kinds a section accepts is **`MONSTER_SECTION_KINDS`**, derived from the
explicit schema tuple in [`section-tuples.ts`](../src/rpg/content/monster/action/section-tuples.ts).
Each section union is `z.discriminatedUnion('kind', tuple)` with a placement
error when a known kind is absent from that tuple. Intrinsic kind schemas are
shared; reaction `trigger` overlays and separate reaction versus legendary
`action-reference` shapes are tuple members, not filters.

| Section           | Kinds                                                                                                     |
| ----------------- | --------------------------------------------------------------------------------------------------------- |
| Actions           | `weapon`, `natural-weapon`, `attack`, `save`, `spell`, `custom`, `multiattack`, `shape-shift`, `teleport` |
| Bonus Actions     | `attack`, `save`, `spell`, `custom`, `leap`, `teleport`, `take-actions`, `shape-shift`                    |
| Reactions         | `spell`, `custom`, `action-reference`, `parry`                                                            |
| Legendary Actions | `action-reference`, `spell`, `custom`, `save`                                                             |

Persisted rows use `kind: 'custom'` for author-written special abilities. Dashboard
copy may still say “Special Ability”; that label is presentation only, not a
stored discriminator.

`multiattack` is valid only in Actions. `leap` and `take-actions` remain Bonus
Actions-only. `teleport` is eligible in both Actions and Bonus Actions; adding
another portable kind is primarily a tuple edit plus dashboard offer registration.
Primary Spellcasting profile rules live in
[`primary-spellcasting-profile.ts`](../src/rpg/content/monster/spellcasting/primary-spellcasting-profile.ts).
Acquisition uses `create:{kind}` offers that follow eligibility (`monsterSectionAllowsKind`);
repeatability locks are section-scoped where a Bonus Actions singleton must not
block the same kind in Actions. Breath Weapon families and the Constrict flat recognized preset are Actions-menu
entries even though they store `kind: 'save'`. Rows do not move into or out of
Legendary Actions, and a row cannot move into a section that does not allow its kind.

`action-reference` points at Actions rows by id. A legendary reference may list
several attacks, and the creature makes one of them. One id may be an attack, a
save, or a special ability. Optional legendary `movement.allowance` is
`half-speed` or `speed`. A reaction reference stores exactly one id, an authored
trigger, and optional additional rules. It has no movement. `parry` stores an
AC bonus and an optional follow-up attack id. Its trigger and response are
generated from the current creature name. An unresolved reference id is not
printed. `leap` stores two positive whole-foot values and prints the jump
sentence. `teleport` stores a distance and an optional other-creature phrase
with a second distance. The destination is always an unoccupied space the
creature can see. `take-actions` stores Dash, Disengage, and Hide. One action
prints that action. Two or more also store whether the creature chooses one or
uses each. A missing choice prints nothing. None of the three kinds is an
encounter movement or action resolver. Legendary actions spend one use from
`legendaryActions.uses.normal`. An optional `legendaryActions.uses.inLair` is printed in the
intro when `lair.enabled` is true and the in-lair total is set. There is no per-option cost.
`shape-shift` is one row across Actions and Bonus Actions. It has no `onlyInFormIds` and is not a Multiattack, legendary, or reaction target. Its description is generated from centrally resolved transformation destinations. See [creature-forms.md](./creature-forms.md).
`onceUntilNextTurn` prints one restriction sentence and is not `limitedUse`.
`spellInvocation: 'use-entry'` is stored only on a legendary spell row and
points at one spell on a shared spellcasting action. Omitting it shares only
that action's ability, and the spell does not have to be on a list. A legendary
spell row has exactly one spell. This remains authoring and display. It does
not track spent uses.

**Mechanical identity** (`familyId`, `recognizedPresetId`) is optional on actions
and template traits. It records which preset family and which recognized variant
the row came from. Display names resolve through
[`readRegisteredIdentity`](../src/rpg/content/preset-family/read-registered-identity.ts)
— not from a stored `preset` string. Copied mechanics (damage, form, reach,
resolution, and the rest) are not reapplied after creation. Detaching clears
only `recognizedPresetId` while keeping `familyId` and mechanics.

### Mechanical definitions and preset offers

The [definition index](../src/rpg/content/preset-family/mechanical-definition-registry.ts)
composes snapshots from the action, monster trait, and creature template owners.
Naming and acquisition read this index directly from every package entry point.

The [action owner](../src/rpg/content/monster/action/presets/action-preset-family-registrations.ts)
validates defaults for Natural Attack, Breath Weapon, and Constrict. The
[scoped offer API](../src/rpg/content/preset-family/preset-offers.ts) takes the
namespace, definition, and family. The picker carries this scope through
selection and copies the owner’s defaults into each draft. The
[section policy](../src/rpg/content/monster/sections/action-section-eligibility.ts)
checks family and variant identity against the accepted action kind before
admitting a preset.

### Action identity and facing

The [monster action identity resolver](../src/rpg/runtime/monster/action/resolve-monster-action-identity.ts)
supplies the structured name and source state to the editor and stat block.
The [action-facing resolver](../src/rpg/runtime/monster/presentation/resolve-action-stat-block-rules-facing.ts)
uses those facts to build the heading and rules document for published detail
and draft preview. The dashboard supplies form values and catalog readiness.

### Save draft normalization

[Save draft normalization](../src/rpg/content/lib/resolution/envelope-save/normalize-save-resolution.ts)
uses the owning attachment to select the active targeting branch. Monster
actions, Death Burst, and portable creature Saves share this path for geometry
and DC cleanup. The dashboard derives form paths from the scoped Save capability and uses one
synchronization path for targeting and requirement fields. Storage normalization
keeps dangling reference IDs available for validation.

**Breath Weapon presets** — Thirteen SRD-aligned save presets (damage halves, conditions,
repeat-save tiers, and note-backed rider breaths) register on the `breath-weapon` family
([`srd-mechanical-coverage.md`](./srd-mechanical-coverage.md#breath-weapon-rider-presets-partial-structure)).
`cold-breath` covers frost damage; **Frost Breath** is a display-name override on that
preset, not a separate id. Acquisition `description` on each preset is menu copy only;
supplemental stat-block rules belong in the save row’s optional assignment `description`
after mechanical formatting.

The add menu nests family rows under
[`ButtonDropdown`](../../../packages/ui/src/components/button/button-dropdown.client.tsx);
selections are opaque [`AcquisitionSelection`](../src/rpg/content/preset-family/acquisition-selection.ts)
values from `family.generic()` or `family.preset(id)`.

`form` is anatomy, not a name.

`form` on a natural weapon is anatomy (`bite`, `claw`, `slam`, `gore`, `ram`,
`sting`, `tail`, `tentacle`, `talons`). It is optional and independent of
`preset`. When `form` is set, only one natural-weapon row per form is allowed on
publish; repeat strikes belong in `multiattack` steps, not duplicate rows.

## Action repeatability

[`action-repeatability.ts`](../src/rpg/content/monster/action/authoring/action-repeatability.ts)
is the contract SSOT shared with dashboard acquisition. Publish validation and
the add menu read the same rules.

| Constraint                                       | Basis                                | Notes                                                                                     |
| ------------------------------------------------ | ------------------------------------ | ----------------------------------------------------------------------------------------- |
| Weapon                                           | `equipmentEntryId`                   | One action per equipped entry                                                             |
| Natural weapon                                   | `form` when set                      | Rows without `form` may repeat                                                            |
| Multiattack, Leap, Teleport, Take Actions, Parry | `kind` (per section)                 | Authoring singleton; Teleport repeatable across Actions once Bonus Actions lock is lifted |
| Constrict                                        | `recognizedPresetId === 'constrict'` | Breath Weapon family rows are repeatable                                                  |
| Primary Spellcasting                             | `profile: 'primary'`                 | Existing spell refinements                                                                |
| Attack, Special, Spell, references               | —                                    | Repeatable                                                                                |

Reaction and legendary `action-reference` rows are repeatable; within-row
reference rules and global action `id` uniqueness are unchanged.

Action identity and add-menu defaults live in the mechanical-definition registry
(see **Mechanical registry** above), with vocabulary search copy in
`vocab/action/action-vocabulary.ts` and resolution defaults in
`content/monster/action/presets/action-presets.ts` (config source for family registration — not a
parallel display-name API).
Core action names (Attack, Grapple, Dash, and the rest) are not rules. Adding a
vocabulary entry must not imply a mechanic.

## `save`

A `save` action stores `dcSource` and a full `effectResolutionSchema`.

Published saves accept only:

- `method.kind` `saving-throw` (`automatic` is rejected)
- `selectionMode` `self` with `areaOfEffect`, or `targets` with `target.kind`
  `creature` and proximity `reach` or `distance`
- damage effects
- outcomes `failed-save` and optional `successful-save`

`dcSource` reuses the monster ability source also used by `attack.bonusSource`:
an ability plus a proficiency flag, or a spellcasting entry. The printed DC is
derived, not stored.

`formatMonsterSaveAction` prints the SRD line (ability, DC, area or target,
failure, success). Hell Hound Fire Breath is the seed example.

Automatic effects (a no-check aura, for example) are not `save` actions. A later
kind can attach the same `effectResolutionSchema` with `method.kind: 'automatic'`.
That kind is not implemented.

## Content trait `save`

[`saveContentTraitSchema`](../src/rpg/content/lib/grants/grants.ts) attaches the
same `resolution` envelope as monster save actions (damage-only library,
full outcome stack). It is not an action row — availability, provenance, and
facing voice follow trait rules. Species heritage options cannot publish
`kind: 'save'`. Authoring uses the shared dashboard composer
(`composeEnvelopeSaveAuthoringFields`). Disposition table →
[effect-resolution/README.md](./effect-resolution/README.md#saving-throw-host-dispositions).

## `multiattack`

Published `steps` are attack groups (`count` + `actionIds`), use clauses (`kind: 'use'`
with `mode: 'single' | 'choice'`), optional `replacement`, and optional `alternative`.
Several attack ids in one group mean "in any combination." `description` appends after a
ready generated sentence.

Semantic rules (references, eligibility, replacement budgets, spell repetition on use
steps, redundant replacement choices, bonus-action prerequisites on alternatives) run on
**publish** via `refinePublishedMultiattack`. Draft saves keep incomplete graphs so
autosave does not discard in-progress edits; see
[validation-messages.md § Multiattack](./validation-messages.md#multiattack-semantic-validation-publish-only).

`formatMonsterMultiattackResult` builds the sentence from the monster name, a single
invocation qualifier (action name, optional pinned spell and cast level, optional
`optional` on single use, `multiattackUseRepetitionPhrase` on single use, and
`if available` suffixes), and optional `bonusActions` for `afterUsingActionId`.
Primary and alternative keep different joins but share one published-step dispatch.
`ready` requires every configured clause; a missing action or spell reference keeps
any realized prefix with `missing-action-reference` or `missing-spell-reference`
instead of voiding the sentence (authored `description` still appends). Weapon names
come from the equipment catalog. `formatMonsterActionReference` remains identity-only
(`actionIds`). Pattern coverage lives in
`runtime/monster/__tests__/fixtures/multiattack-pattern-fixtures.data.ts`.

## Creature trait templates

Trait mechanics are not action presets. `content/creature/traits` keeps a
versioned registry (`CREATURE_TRAIT_TEMPLATE_ENTRIES`). A species or monster
row stores `templateId`, optional `familyId` / `recognizedPresetId`, optional
config, and display overrides. Reading the row resolves grants from the registry.
Nothing copies those mechanics into the row, and a later edit of config does not
rewrite the registry.

Monster descriptive traits use `definitionId` (mechanic) plus the same optional
family fields. Configurable traits with named variants (Damage Aura, Amphibious,
and the rest) register preset families in
[`monster-trait-preset-family-registrations.ts`](../src/rpg/content/creature/monster-trait-preset-family-registrations.ts).
Acquisition aliases on vocabulary entries are search copy for those families, not
separate preset ids.

## Not in this model

Available-actions resolver, encounter picker, action grants, variable legendary
costs, movement execution, and a structured condition effect. Grappled or
restrained text on a save stays
in an outcome `note` until a condition effect exists on the envelope.

## Extending this model

Owner-scoped checklists (preset variants, new action kinds/sections, shared
effects, portable grants, facing/equipment surfaces) →
[mechanics-extension-walkthroughs.md](./mechanics-extension-walkthroughs.md).
