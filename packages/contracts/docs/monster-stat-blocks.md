# Monster stat blocks

Monster records in `@rpg/contracts` store authored stat-block inputs. **`deriveMonsterStatBlock`** in `runtime/monster/stat-block.ts` turns a parsed `MonsterBody` plus equipment and skill catalogs into display-ready numbers (AC, HP, attacks, saves, skills, passive Perception, XP).

## Fidelity principle

Derived values follow SRD 5.2.1 table math unless the body explicitly overrides a field (for example CR 0 `experiencePointsOverride`). Hit dice averages use the shared `averageStatBlockHitPoints` helper (full dice pool average plus Constitution per die, floored). Hit die faces come from `CREATURE_SIZE_HIT_DIE`. When more than one size is permitted, `resolveMonsterHitPoints` uses the largest base size. Alternate-form sizes are not an input, so a Werebear stays 18d8 and a Vampire stays 23d8. That matches the current SRD stat blocks in this catalog. It is an application convention, not a claim that every future creature derives hit points the same way.

## Resolver policies

- **Natural weapons** are always treated as proficient for attack bonus.
- **Weapon actions** use equipment catalog rows; names fall back from action → instance custom name → equipment name.
- **Limited use** on any kind is optional. An absent limit is at will. A present limit is rendered in the heading from `formatLimitedUseNotation` (`stat-block` style), for example `(Recharge 5–6)` or `(Recharges after a Short or Long Rest)`. `formatMonsterEntryHeading` resolves the base name's form qualifier from `onlyInFormIds`. `formatMonsterQualifiedHeading` appends that qualifier in the same parenthesis when the row is restricted: `(Recharge 5–6; Vampire Form Only)`. The qualifier lists form names in stored id order. An absent restriction and an empty `onlyInFormIds` list both omit the qualifier. An unknown id prints `Missing form (${id})`. A known form with a blank name prints `Untitled form`. Spell-entry headings still come from `formatMonsterSpellEntry` and do not yet include the form qualifier.

## Heading rollout

Monster action previews use the same facing resolver as published stat-block
rows. The resolver applies the entry heading qualifier to the resolved action
identity. Master–detail list rows use their editor titles and omit the form
qualifier. See the [dashboard action preview guide](../../../../apps/dashboard/src/features/content/monsters/lib/actions/previews/README.md).

- Spell detail headings omit the form qualifier until `formatMonsterSpellEntry` accepts it. Wrapping that heading would add a second parenthesis.
- Bonus-action preview HTML still repeats a limited-use heading in the body.
- Editor ordinals such as `Attack 2` stay off the published stat block.
- **Saving-throw actions** (`kind: 'save'`) do not store the printed sentence. `formatMonsterSaveAction` builds the heading with `formatMonsterLimitedUseHeading` and the body from `abilitySaveDc`, `formatAreaGeometry(..., 'stat-block')`, stat-block damage averages, and the envelope outcomes. Hell Hound Fire Breath is the seed parity case.
- **Multiattack** (`kind: 'multiattack'`) does not store the printed sentence. `formatMonsterMultiattackResult` builds attack groups, use clauses (including pinned spells and use-clause repetition via `multiattackUseRepetitionPhrase`), one replacement, and one alternative from one shared invocation qualifier. Primary and alternative sequences use different joins but the same published-step dispatch. `status: 'ready'` means every configured primary, replacement, and alternative clause is realized, including `afterUsingActionId` when set. A configured reference that fails to resolve yields `unavailable` with any realized prefix sentence and `missing-action-reference` or `missing-spell-reference`; the generated sentence is not dropped (authored `description` still appends after it). Catalog pending, catalog error, and missing steps still return before formatting with no partial sentence. `formatMonsterMultiattack` stays ready-only and returns `''` otherwise so catalog golden sentences do not accept partial prose. Weapon names come from the equipment catalog. The optional prose suffix `if available` is derived at format time from configured usage restrictions on referenced actions (`limitedUse`, `onceUntilNextTurn`, and per-spell limits on pinned Spellcasting choices), not stored on the Multiattack row. Pattern-class coverage lives in `runtime/monster/__tests__/fixtures/multiattack-pattern-fixtures.data.ts` (one fixture per SRD structural class, not per creature). Draft persistence does not run publish Multiattack refinements; see [validation-messages.md](./validation-messages.md#multiattack-semantic-validation-publish-only).
- **Action reference** (`kind: 'action-reference'`) does not store the printed sentence. `formatMonsterActionReference` resolves action identity only (`actionIds`); it does not read spell pins from Multiattack use clauses. Several attack ids read as "makes one A or B attack." One save or special ability reads as "uses" that name. A missing id prints nothing. Legendary rows may set `movement.allowance` to `half-speed` or `speed`, and `withoutOpportunityAttacks` adds "without provoking Opportunity Attacks." A reaction reference stores one id and may append authored additional rules after that sentence.
- **Legendary intro** is `formatLegendaryActionUsesIntro`. It prints stored totals as `3` or `3 (4 in Lair)` when `lair.enabled` and `uses.inLair` are set.
- **Challenge row** with in-lair XP is `formatCrStatRow` when `lair.enabled` and `lair.experience` are set. See [srd-lair-legendary-audit.md](./srd-lair-legendary-audit.md).
- **Spell actions** do not store the printed spell list. `formatMonsterSpellEntry` generates it from `spells`, each spell's limit, the entry limit, and catalog spell names. A legendary `use-entry` row does not store its own cast level. The sentence inherits that level from the Spellcasting action and prints "(level N version)" when the level is above the spell's own. Unresolved ids render via `presentSpellReferenceDisplayName` (e.g. "Spell reference unavailable"). `deriveMonsterStatBlock` adds save DC and attack bonus for each spell entry, following `castingAbility.shared` to the target entry's ability. Legendary Actions are not spellcasting sources. Save DC is `abilitySaveDc` and spell attack bonus is `spellAttackBonus`, both in `runtime/creature/ability/spell-dc.ts`.
- **Attack derivation** skips `save`, `multiattack`, `action-reference`, `parry`, `leap`, `teleport`, `take-actions`, `special`, and `spell`. Only `weapon`, `natural-weapon`, and `attack` become attack lines. Those kinds are valid in Actions. Bonus Actions omit `weapon` and `natural-weapon`. Reactions and Legendary Actions omit them as well.
- **Leap and Take actions** are bonus actions only. **Teleport** may appear under Actions or Bonus Actions; the formatter is section-independent. `formatMonsterLeap`, `formatMonsterTeleport`, and `formatMonsterTakeActions` build the body from the creature's current name. A missing distance or an open teleport passenger without `withinFeet` omits the body. Passenger phrasing uses shared target requirements (`passenger.requirements`). For take actions, preview and stat-block phrasing uses `formatTakeActionsEffectiveCombination`: one standard action ignores `combination`; with two or more, absent `combination` reads as **chooses one** for display only (publish validation still requires an explicit choice when two or more are stored). Distances are positive whole feet. The authoring presets are not a maximum. Take actions uses the Dash, Disengage, and Hide vocabulary labels in that order.
- **Parry** (`kind: 'parry'`) is a reaction. It stores `acBonus` (an authoring integer from 1 to 10, default 2) and an optional `followUpActionId`. It does not store a trigger or a weapon. `formatMonsterParryTrigger` and `formatMonsterParryResponse` use the creature's current name. The response is omitted until the bonus is valid. An unresolved follow-up omits only the on-miss sentence.
- **Reactions** with an authored `trigger.text` render `Trigger:` and then `Response:`. Custom reactions and reaction references require that trigger when published. A spell reaction's authored trigger is an additional condition. `resolveMonsterReactionTrigger` still returns each referenced reaction spell's own trigger. Parry's trigger is generated and is not that field.
- **Armor class** is `{ naturalArmorBonus?, fixedAcOffset? }`. Offsets are protection magnitudes; displayed AC comes from required `armorClassRules` (`mode` and `base`). Natural armor and worn body armor are both candidates; the higher protection wins, and a tie uses the armor. An equipped shield and its enhancement always apply once. `fixedAcOffset` replaces the displayed total and keeps `calculatedAc` on the resolution, unless ownership is already invalid. Body-armor DEX comes from `resolveArmorDexterityRule` (light adds the full modifier, medium caps it at +2, heavy adds none) and is not stored on the armor record. A second owned body armor or shield, or a quantity other than 1, makes Armor Class unavailable even when the extra piece is unequipped and even when a fixed offset is set. The monster adapter in `runtime/monster/armor-class.ts` calls the shared `resolveCreatureArmorClass`. `deriveMonsterStatBlock` requires `armorClassRules` and a magic-property provider.
- **Comparing Armor Class** uses `compareArmorClass` in `vocab/mechanics/armor-class-scale.ts`. It returns a positive number when the first AC is better protection than the second, in both ascending and descending modes. Future hit resolution must take `ArmorClassRules` and call this comparator. Do not compare Armor Class numbers with `<` or `>`. Display copy follows the same direction: ascending plate is `18 (no Dex)` and a shield is `+2`; descending base 10 plate is `2 (no Dex)`, leather at base 9 is `8 - Dex`, and a shield is `-2`. The scale module is the only place a sign is applied.
- **Unarmored base** is campaign mechanics (`armorClass.base`, with `mode`). Preset bundles live in `EDITION_PRESET_MECHANICS`. `resolveMechanicsPatch` fills a sparse patch, and `systemDefaultArmorClassRules` is the only default selection. Changing the base or direction rewrites no stored offsets. Base 9 ascending shows plate (offset 8) as 17. Numeric bases outside the scale module and the preset bundles are rejected by `armor-class-base-guard.test.ts`.
- **Armor proficiency** is not stored and is not an input to Armor Class. The dashboard row status treats an owned armor or shield catalog row as proficient. The AC resolver does not apply a non-proficiency penalty.
- **`armor_class` equipment modifiers** on instances adjust the armor candidate (or the shield, for shield enhancements) through `toEquippedArmorPiece` (shared with character inventory). Magic armor enhancement applies only when that armor wins.

## Campaign access

System monsters default to **DM-only** campaign visibility via `CONTENT_ACCESS_CAPABILITIES.monsters.defaultVisibilityMode`.

See also `docs/runtime-resolution-boundaries.md`, [srd-mechanical-coverage.md](./srd-mechanical-coverage.md), [creature-trait-inventory.md](./creature-trait-inventory.md), and `apps/api/docs/campaign-access-enforcement.md`.

## Family and class classifications

Monster bodies optionally store `creatureFamilyIds` and `classIds` beside the existing
`creatureType`. Family ids resolve the lightweight `creature-families` vocabulary; class
ids resolve existing class content (for example `srd-cc-5.2.1:wizard`). These are explicit
printed classifications, not character levels, grants, spellcasting progression, or
inferred capabilities. Lycanthrope and Titan are Monstrosity-compatible families;
Chromatic and Metallic are Dragon-compatible families.

`formatMonsterClassification` composes the type and direct family/class labels, in
authored order with families first: `Undead (Wizard)` or `Dragon (Chromatic)`. Empty
lists omit parentheses. Unknown references remain visible; disabled/draft references
retain diagnostics. Detail and edit preview share this formatter.

Publish checks validate family status/type compatibility and class referenceability.
Drafts retain incomplete or incompatible selections. Changing creature type never
clears classifications. Empty new lists are omitted; clearing existing lists uses
explicit API tombstones so previous values do not return after save. Family parent
metadata never adds ancestor membership, inherited compatibility, or printed labels.

SRD seed backfill: Mage → Wizard (printed p. 305), Lich → Wizard (p. 304), verified
against the [official SRD 5.2.1](https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf).
Only classification ids were added; other monster data was retained.
