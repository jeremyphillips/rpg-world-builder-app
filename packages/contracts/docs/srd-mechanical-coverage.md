# SRD mechanical coverage

Shared-model gaps that monster and class-feature authoring runs into. Class spellcasting ownership and generated rules text → [docs/content-types.md](../../../docs/content-types.md#class-spellcasting-reference). This is not a monster-only ruleset and not a modeling schema. Spell effects stay in the spell-resolution docs. Stat-block math stays in [monster-stat-blocks.md](./monster-stat-blocks.md).

Agents assess and review monsters without editing this file. An approved authoring or implementation pass updates a gap and appends the capability log. Approving a prose fallback does not close the gap.

## Lifecycle

`open` → `proposed` → `approved` → `implemented` → `verified`, plus `deferred` and `rejected`.

Keep the evidence when a gap is verified. Deficiency types are not interchangeable:

- Missing structured capability.
- Missing runtime resolution.
- Missing authoring UI.
- Missing stat-block presentation.
- Incomplete source data. This is not a schema gap.
- Supported but unverified. This is not a reason to add a field.

## Gaps

### `creature-forms`

- Concept: multiple defined forms on one stat block, including stable profile identity, true-form designation, size overrides, a generated Shape-Shift action, and a derived Forms trait when that action is absent.
- Implemented: unified defined forms, central identity and destination resolution, size, movement, and speech overrides, the Shape-Shift kind in Actions and Bonus Actions, equipment and prerequisite sentences, `onlyInFormIds` on actions and traits, heading qualifiers, single-level form advisories, and lifecycle-planned removal that keeps an emptied restriction invalid.
- Not this model: stat-block replacement, mist restrictions, involuntary shifts, and Multiattack replacement. Those stay on `stat-block-replacement` or their own gaps. A **catalog creature id** reference for “become another stat block” is not this model either — see [creature-forms.md](./creature-forms.md#catalog-stat-block-reference-deferred).
- Evidence: [creature-forms.md](./creature-forms.md).
- Representative: none seeded.
- Importance: essential for lycanthropes, the Vampire, and the other Shape-Shift creatures.
- Owner: creature forms and the monster Shape-Shift action.
- Approval: open. Implementation: sizes and Shape-Shift started.

### `creature-movement-alternative`

- Concept: one mutually exclusive pair of movement modes at a single speed on the monster definition, chosen later by the GM, while fixed speeds on `movement` remain simultaneous.
- **Implementation: partial (definition + presentation).** Optional `movementAlternative` on published monster bodies; overlap refine with fixed `movement`; `movementModeAvailability`; Speed line and Spider Climb conditional prose. Species and form overrides omit the field.
- Not this model: encounter instance selection, multiple alternative groups, per-mode different speeds, or copying the chosen mode into `movement` at publish time.
- Evidence: [movement-mode.ts](../src/rpg/vocab/movement-mode.ts), [creature-trait-inventory.md](./creature-trait-inventory.md#movement-alternative-shipped).
- Representative: **Swarm of Insects** (`srd-cc-5.2.1:swarm-of-insects`) — movement + Swarm + Spider Climb presets only; actions empty.
- Importance: essential when the SRD prints “Climb or Fly (GM's choice)” without fixing both speeds on the block.
- Owner: movement vocabulary + monster stat presentation.
- Approval: approved for the first slice. Implementation: verified on catalog seed. Encounter selection: deferred.

### `creature-roll-adjustment-evaluation`

- Concept: applying stored `creatureRollAdjustmentSchema` grants (advantage, disadvantage, circumstances such as `in-light` with the light-exposure primitive) during play, including stacking and cancellation with spells and conditions.
- Deficiency: missing runtime resolution. Grants and template `resolveGrants` paths persist payloads; Sunlight Sensitivity now matches SRD attack + ability-check targets in storage.
- Spell parity: spell resolution does not emit roll adjustments — see [effect-capability-roadmap.md](./effect-resolution/effect-capability-roadmap.md).
- Environmental exposure (Bright Light vs sunlight-present) has no shared state vocabulary yet — traits must not grow a private exposure engine.
- Owner: shared roll consumer in `runtime/creature` (future).
- Approval: open. Implementation: **blocked**.

### `creature-damage-aura`

- Concept: end-of-turn (or start-of-turn save) emanation damage and fear/condition auras shared across Heat Aura, Fire Aura, Fear Aura, and similar traits.
- Deficiency: Heat/Fire aura **authoring** is the `damage-aura` configurable preset (emanation distance, timing, audience, damage). Fear Aura and condition auras stay separate traits. Fire Elemental ignition is not `details`. Play-time pulse resolution remains open.
- Owner: `damage-aura` preset for emanation damage authoring; shared runtime pulse deferred.
- Approval: partial for damage authoring. Implementation: **shipped for authoring** (`damage-aura` preset); runtime evaluation **deferred**.

### `creature-hp-state`

- Concept: HP thresholds (bloodied), regeneration at 0 HP, Undead Fortitude saves, vampire sunlight pulse damage at turn start.
- Deficiency: missing HP state machine on creatures.
- Owner: deferred `runtime/creature` state shared with any content type that triggers on 0 HP.
- Approval: deferred. Implementation: not started.

### `stat-block-replacement`

- Concept: a creature takes another creature’s stat block, such as Incubus Form, Succubus Form, or Shapechange.
- Not this model: `creature-forms`, which changes sizes on one stat block. The duration-bound spell counterpart is the spell modeling code `transformation-model-missing`.
- Importance: essential when the source replaces the block.
- Owner: deferred.
- Approval: deferred. Implementation: not started.

### `legendary-actions`

- Concept: a legendary-action section on the shared monster action model.
- Implemented: the section, one shared uses pool, optional in-lair uses, `action-reference` rows (including a movement allowance), shared-ability spells, `use-entry` spell references, catalog spells cast from the section, structured `save` rows (same schema and formatter as Actions), and the `onceUntilNextTurn` sentence. Legendary Actions store `action-reference`, `spell`, `special`, and `save`.
- Not this model: per-option costs, movement execution, and encounter tracking of spent uses. A legendary save that is its own effect stays on `legendary-saves`. Condition riders stay on `save-conditions`.
- Evidence: [action-architecture.md](./action-architecture.md) and [effect-resolution/monster-actions.md](./effect-resolution/monster-actions.md).
- Representative: none seeded. Seeded SRD parity is unverified.
- Importance: essential when the source has the section.
- Owner: monster action sections.
- Approval: open. Implementation: section model implemented. Seed verification not started.

### `legendary-saves`

- Concept: a legendary action that is its own saving-throw effect, not a reference to an action in Actions.
- **Implementation: partial.** Legendary Actions accept `kind: 'save'` and reuse the shared Save editor and `formatMonsterSaveAction`. End-to-end coverage is **`full`** for damage-area saves that fit the envelope (e.g. Lich Disrupt Life DC, emanation, half on success, `onceUntilNextTurn`) and **`partial`** when SRD qualifiers or condition-primary outcomes still need `description` or `save-conditions` work (e.g. Solar Blinding Gaze, compound teleport + save).
- Evidence: Lich Disrupt Life, Solar Blinding Gaze, Kraken Toxic Ink, Adult Black Dragon Cloud of Insects, Sphinx Weight of Years, and Adult Gold Dragon Banish (Open5e `srd-2024`). Inventory and exemplar matrix → [srd-action-inventory.md](./srd-action-inventory.md).
- Remaining fallback when the envelope is insufficient: `description` on the save or `special` row, or outcome `note` effects — not a parallel prose saving-throw object (removed from special actions and custom traits).
- Importance: common in 5.2.1 legendary sections.
- Owner: the shared `save` kind and the monster legendary union. Condition-primary cases also depend on `save-conditions`.
- Approval: open for remaining exemplars. Implementation: section eligibility + dashboard acquisition; reference inlining (Approach A) not required when saves live in the legendary section.

### Breath Weapon rider presets (partial structure)

**Repulsion**, **Slowing**, and **Weakening** breath register as presets with honest partial envelopes: structured fields where the save model allows them, outcome **notes** for push distance, action-economy riders, and Strength debuff text, plus `occupantRequirements` written clause on weakening for targets not already affected. Push, speed halving, and damage penalties remain play-time until dedicated outcome kinds exist.

Registered presets live in [`action-preset-family-registrations.ts`](../src/rpg/content/monster/action/presets/action-preset-family-registrations.ts). **Frost Breath** is not a second preset: acquire `cold-breath` and set `name: 'Frost Breath'` when the stat block prints that label. Registry `description` is the short acquisition hint; optional assignment `description` on the save row holds supplemental rules only (wake rules, sizing riders) after [`formatMonsterSaveAction`](../src/rpg/runtime/monster/format-monster-save-action.ts) — do not duplicate generated save prose there.

### `save-conditions`

- Concept: a saving-throw outcome that applies a condition such as grappled, restrained, or paralyzed.
- **Implementation: partial (v1).** Shared ordered outcome effects (`outcome.effects`), `repeatSave` with second-stage condition replacement (`replacesConditionId`), and optional `failed-or-successful-save` notes ship on the shared resolution envelope — see [monster-actions.md](./effect-resolution/monster-actions.md).
- Remaining deferrals: play-time repeat enforcement, Aboleth-style layered removal, escape DC modeling as structured fields, and spell save UI for repeat-save (persist-only today).
- Importance: essential when the condition is the feature's main effect.
- Owner: shared effect envelope + ordered-effect primitive (monsters and spells).
- Approval: open for remaining deferrals.

### `trait-spellcasting`

- Concept: a trait that casts spells, such as Coven Magic, rather than a spell action.
- Deficiency: missing structured capability. Traits store a name and a description.
- Evidence: [spellcasting-authoring.md](../../../apps/dashboard/src/features/content/monsters/docs/spellcasting-authoring.md). An Open5e payload that omits the trait is incomplete source data on that assessment, not this gap.
- Current fallback: trait description. Prose does not close the gap.
- Importance: essential for creatures whose casting is the trait.
- Owner: a later shared casting section. The spell action's ability shape is the one to reuse. Character applicability is indirect. Species and class traits can need the same "this feature casts these spells" shape.
- Approval: open. Implementation: not started.

### `spell-list-omits-dc-and-attack`

- Concept: the printed spellcasting sentence's save DC and, when the SRD prints it, spell attack bonus.
- Deficiency: missing stat-block presentation for the attack-bonus clause. `deriveSpellcastingLines` already computes both numbers. The save DC is printed when a listed spell has a saving-throw resolution.
- Evidence: [monster-stat-blocks.md](./monster-stat-blocks.md). `formatMonsterSpellEntry` prints `spell save DC N` only when that entry has a direct casting ability and one of its own spells has `resolution.method.kind === 'saving-throw'`. The number is the derived `saveDc`. A prose-only save spell does not count, and a missing resolution is not treated as "no save." Mage's Fireball supplies the method. The catalog fixture expects the excerpt sentence with DC 14. That is a monster SRD fixture for the save-DC clause only.
- Current fallback: none. Do not paste the SRD DC into description HTML. The spell attack bonus is still omitted. Do not add it from a separate attack such as Arcane Burst. Green Hag is the future case that needs both numbers, once a listed spell has `resolution.method.kind === 'attack'`.
- Importance: essential when the SRD sentence includes the number.
- Owner: `formatMonsterSpellEntry` and monster display. The math stays in `runtime/creature/ability/spell-dc.ts`. Characters already use the same DC and attack functions.
- Approval: open. Implementation: save-DC clause verified for Mage. Attack-bonus clause not started.

### `learned-collection-acquisition`

- Concept: Wizard spellbook acquisition beyond level gains — copying found spells, copying a book, rebuilding from prepared spells, backup books, and the spellbook item's physical properties (Tiny, readable only by you or _Identify_, chosen appearance).
- Deficiency: missing structured capability. Only level-based acquisition exists (`spellSelection.acquisition`).
- Related fields: `spellSelection.model: 'prepareFromLearnedCollection'`, `collection: 'spellbook'`, `acquisition`, `requiredGear: ['spellbook']`, and the `spellbook` equipment item.
- Owner: the learned-collection model.
- Approval: deferred. Implementation: not started.
- Runtime impact: characters cannot add found spells to a spellbook today, and generated Wizard rules omit the sidebar.

### `spell-slot-tracking`

- Concept: expended spell slots and rest restoration.
- Deficiency: missing runtime resolution.
- Data: `SlotProgression.recovery`.
- Owner: a future character resource-state pass.
- Approval: open. Implementation: not started.
- Resolve when: a rest workflow restores pools using `restMeetsRecovery`.

### `spell-replacement-execution`

- Concept: level-up and Long Rest replacement for cantrips, repertoire, and prepared spells.
- Deficiency: missing runtime resolution.
- Data: compiled `mutation` and the `mutable` membership flag.
- Owner: a future level-up wizard and a sheet prepared-spells editor.
- Approval: open. Implementation: not started.
- Resolve when: both workflows enforce `trigger` and `limit`.

### `weapon-alternate-modes`

- Concept: versatile two-hand damage as a second damage profile.
- Deficiency: missing runtime resolution of that alternate damage. A thrown melee weapon is one profile with melee and ranged modes and one attack bonus. Ammunition use is not part of this gap.
- Evidence: [weapon-action-modes.md](../../../apps/dashboard/src/features/content/monsters/docs/weapon-action-modes.md). Versatile stays on `unresolvedCapabilities`. Kobold Warrior's dagger sentence is a monster fixture for the thrown combined line.
- Current fallback: the primary line, plus the unresolved-capability flag. Do not invent a second bonus.
- Importance: standard. It becomes essential only when the SRD prints a second line the seed must match.
- Owner: weapon attack profile. Characters meet versatile and thrown through inventory, not monster weapon actions.
- Approval: open. Implementation: not started.

## Seed coverage inventory

Recorded 2026-11-09 from Open5e `srd-2024` details and the catalog fixtures. A listed literal is a monster SRD fixture. Anything else is unverified. None of these monsters is fully verified.

- **Kobold Warrior** (`srd-cc-5.2.1:kobold-warrior`, `srd-2024_kobold-warrior`). Fidelity not yet verified for the whole block. Open5e: AC 14, HP 7 (`3d6 - 3`), dagger `+4` and `4 (1d4 + 2)` as one melee-or-ranged line (reach 5 or 20/60). Monster fixtures: AC 14, dagger attack bonus 4. Descriptive: Pack Tactics, Sunlight Sensitivity. The dagger sentence is a monster fixture for melee and ranged on one bonus. Versatile damage remains `weapon-alternate-modes`. Disposition: text-supported. Outstanding seed correction: none from this review.
- **Skeleton** (`srd-cc-5.2.1:skeleton`, `srd-2024_skeleton`). Fidelity not yet verified. Open5e: AC 14, HP 13 (`2d8 + 4`), shortsword and shortbow `+5` and `6 (1d6 + 3)`, poison immunity, exhaustion and poisoned. The seed also stores a bludgeoning vulnerability. Open5e’s vulnerability list is empty, and no excerpt confirms it. Monster fixtures: schema and slug only. Disposition: corrections recommended for that vulnerability. The seed was not changed.
- **Knight** (`srd-cc-5.2.1:knight`, `srd-2024_knight`). Fidelity not yet verified. Open5e calls the AC natural armor. The seed reaches AC 18 with equipped plate, which matches the tested total. Greatsword and heavy crossbow use catalog weapons, a crossbow damage override, and radiant on-hit damage. Parry is a `special` reaction whose +2 AC stays prose. The seed stores a frightened immunity. Open5e’s condition list is empty, and no excerpt confirms it. Monster fixtures: initiative `+0 (10)`, HP 52, AC 18, both attack lines, the multiattack sentence, and Parry’s kind. Disposition: corrections recommended for frightened. The seed was not changed.
- **Mage** (`srd-cc-5.2.1:mage`, `srd-2024_mage`). Fidelity not yet verified. Monster fixtures: initiative `+2 (12)`, HP 81, AC 15, Arcane Burst `+6` / `16 (3d8 + 3)`, the multiattack sentence, derived spellcasting `saveDc` 14 and `attackBonus` 6, and the Spellcasting sentence `spell save DC 14`. The attack bonus is not printed. Spell bodies stay on the spell records. Gap: `spell-list-omits-dc-and-attack` for the attack-bonus clause only. `fixedAcOffset` stays, because the excerpt includes Mage Armor in the AC. Disposition: text-supported for the seed. No seed change.
- **Lich** (`srd-cc-5.2.1:lich`, `srd-2024_lich`). Text-supported for the non-legendary block. Monster fixtures: AC 20, HP 315, Paralyzing Touch `+12` / `15 (3d6 + 5)` cold plus Paralyzed until the lich's next turn, Eldritch Burst `+12` / `31 (4d12 + 5)` force, the multiattack sentence, and spellcasting `saveDc` 20 / `attackBonus` 12. Fireball and Lightning Bolt are stored with `castAtLevel` 5. The spell records stay level 3. Legendary actions are absent. Initiative resolves to Dexterity `+3`; the payload's `+17` is not stored. Languages "All" is not enumerated. Legendary Resistance is 4/day; the lair's fifth use stays in the name. Disposition: text-supported.
- **Hell Hound** (`srd-cc-5.2.1:hell-hound`, `srd-2024_hell-hound`). Fidelity not yet verified. Monster fixtures: initiative `+1 (11)`, HP 58, AC 15, bite `+5` / `7 (1d8 + 3)` plus `1d6`, the multiattack sentence, and Fire Breath’s heading and DC 12 / `17 (5d6)` body. Pack Tactics is trait prose. Fire immunity, darkvision, and Perception are stored and untested. Disposition: text-supported. No seed change.
- **Swarm of Insects** (`srd-cc-5.2.1:swarm-of-insects`, `srd-2024_swarm-of-insects`). Partial seed by design: Walk 20, `movementAlternative` Climb or Fly 20 (not Open5e’s simultaneous fly on the speeds record), Blindsight 30, CR 1/2, Swarm + Spider Climb preset traits. Catalog fixtures: Speed line, conditional Spider Climb sentence, empty `actions`. Bites and full stat-block parity are **not** seeded. Disposition: movement-alternative slice verified; combat block unverified.

## Shared capabilities

A monster SRD fixture is an assertion in `packages/catalog/src/monsters/index.test.ts`. A contract fixture is a resolver test that is not that seed.

- Natural armor. Supported and resolved. Monster fixture: Hell Hound AC 15. Kobold Warrior AC 14 is the same capability with a different bonus.
- Equipped weapon attack. Supported and resolved. Monster fixtures: Kobold dagger bonus 4. Knight greatsword and heavy crossbow bonuses.
- Weapon damage override. Supported and resolved. Monster fixture: Knight heavy crossbow `2d10` with no ability modifier in the expression.
- On-hit extra damage. Supported and resolved. Monster fixtures: Knight radiant `1d8`. Hell Hound bite fire `1d6`.
- On-hit condition with a prose qualification, and an on-hit note. The attack profile stores and prints them. They do not change the attack bonus or the damage total. Contract fixture: Paralyzing Touch. This does not close `save-conditions`. Repeat saves, removal, and escape are still absent.
- Unconditional magic-property on-hit damage. The same profile appends it after action effects. Contract fixture: an extra-fire preset. Flame Tongue's extra fire applies only while ablaze, so that damage stays descriptive.
- Natural weapon. Supported and resolved. Monster fixture: Hell Hound bite.
- Save damage and recharge. Supported and resolved. Monster fixture: Hell Hound Fire Breath.
- Multiattack sentence. Supported and resolved. Monster fixtures: Knight, Mage, Hell Hound.
- Spell save DC presentation. Supported and resolved when a listed spell’s resolution method is `saving-throw`. Monster fixture: Mage sentence with DC 14. Prose-only save spells still omit the DC.
- Spell attack bonus on the Spellcasting sentence. The number is derived (`attackBonus` 6 on Mage). It is not printed. Not a monster fixture for presentation.
- Thrown melee and ranged modes. Supported on one attack bonus. Monster fixture: Kobold Warrior dagger sentence. Versatile two-hand damage remains `weapon-alternate-modes`.
- Unresolved movement alternative on Speed. Supported in presentation only. Monster fixture: Swarm of Insects `20 ft., Fly or Climb 20 ft. (GM's choice)`. Encounter selection of the mode is not implemented.
- Spider Climb conditional lead clause from `movementModeAvailability`. Supported in preset facing. Monster fixture: Swarm of Insects catalog trait row. Roll evaluation and climb mode selection at runtime remain deferred.

## Capability log

Append after an approved authoring pass.

- **Lich** (`srd-cc-5.2.1:lich`). Verified the non-legendary attack lines, multiattack sentence, and spellcasting save DC. Reused equipped-attack resolution, on-hit conditions, spell references, and Legendary Resistance. Opened no new gap. `legendary-actions`, `save-conditions`, and the lair's fifth resistance use stay open. Fixtures are the attack sentences, AC 20, and HP 315. Other SRD undead with on-hit conditions can reuse the same rider. The on-hit condition model was already in place; this seed did not add one.
- **Creature forms.** Implemented `creature-forms` for stable identity, true-form designation, size overrides, form restrictions, and Shape-Shift; retained `stat-block-replacement` as deferred. No creature was seeded.
- **Movement alternative.** Implemented `creature-movement-alternative` definition, validation, Speed formatting, monster authoring disclosure, Spider Climb availability prose, and catalog proof on Swarm of Insects (traits and movement only). Opened `creature-roll-adjustment-evaluation`, `creature-damage-aura`, and `creature-hp-state` as blocked/deferred in docs only.
