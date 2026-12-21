# Creature type recommendations for monster editing

Research and architecture proposal · 21 December 2026 · No runtime changes

**Give each creature type an editable set of suggestions.** Start with alignment, sizes, senses, skills, languages and action families. Show a suggestion where the author makes that choice. Changing type should refresh the suggestions and leave every authored value alone.

For example, a new Dragon could offer Darkvision and Blindsight in Senses, Perception and Stealth in Skills, Draconic in Languages and Breath Weapon in Actions. The author picks the range and breath variant. A Wyvern can skip breath entirely. A campaign that mainly uses wyverns can clear the Dragon action suggestion once for everyone.

## How to read the evidence

I counted 331 distinct creature keys across 14 types from [Open5e v2, SRD 2024 only](https://api.open5e.com/v2/creatures/?document__key=srd-2024&limit=500). I checked sizes and the equipment example against the [Wizards of the Coast SRD 5.2.1 PDF](https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf). Counts describe this roster. Related stat blocks, generic NPC roles and repeated age bands can inflate them.

Conviction describes **how useful the suggestion is from type alone**. It belongs in this review, outside the editable data and monster UI.

- **High** means a clear recurring association with a useful authoring choice. Seed it even with exceptions.
- **Medium** means a meaningful tendency with a smaller sample, correlated variants or competing explanations. Seed only the named exceptions in the decision column. Keep other candidates available for campaign authors.
- **Low** means weak discrimination or a missing condition. Leave it out of the system defaults.

The table gives hits out of the type total in column one. Each value has its own count unless explicitly grouped. The last column specifies the proposed non-language seeds. The language table below covers every existing affinity.

| Type (total)     | High                                                                      | Medium                                          | Low or misleading                                              | Seed decision                                                                                    |
| ---------------- | ------------------------------------------------------------------------- | ----------------------------------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Aberration (9)   | —                                                                         | Darkvision 7                                    | Stealth 5, Perception 4                                        | Hold. Darkvision is common across the roster.                                                    |
| Beast (91)       | Unaligned 91                                                              | —                                               | Perception 52, Darkvision 40                                   | Unaligned                                                                                        |
| Celestial (13)   | —                                                                         | Good 10, flight 10, Perception 9                | A single special sense (Darkvision 6, Truesight 5)             | Offer all three good alignments.                                                                 |
| Construct (10)   | Unaligned 8                                                               | Darkvision 7                                    | Blindsight 4                                                   | Unaligned                                                                                        |
| Dragon (45)      | Darkvision 45, Perception 43, Stealth 42, Blindsight 42, Breath Weapon 42 | Flight 42                                       | One moral outlook (20 evil, 21 good), one range or damage type | All five high choices                                                                            |
| Elemental (17)   | Darkvision 15                                                             | —                                               | Neutral 8, one movement mode                                   | Darkvision                                                                                       |
| Fey (15)         | —                                                                         | Darkvision 12, Stealth 10                       | A single alignment                                             | Stealth only. It distinguishes Fey better than Darkvision.                                       |
| Fiend (29)       | Evil 29                                                                   | —                                               | Darkvision 20, Perception 14                                   | All three evil alignments                                                                        |
| Giant (10)       | Large or Huge 9                                                           | Perception 8, evil 7                            | A single mandatory size                                        | Offer Large and Huge individually.                                                               |
| Humanoid (26)    | Medium or Small 26 (PDF)                                                  | Neutral 25                                      | Small alone                                                    | Offer Medium and Small individually. Generic NPC neutrality is a poor cue for a named character. |
| Monstrosity (37) | —                                                                         | Darkvision 27                                   | Unaligned 17, Perception 22                                    | Hold. Evil is almost as frequent as Unaligned (16).                                              |
| Ooze (4)         | —                                                                         | Unaligned 4, Blindsight 4                       | Stealth 1                                                      | Seed both unanimous tendencies with small-sample caution.                                        |
| Plant (6)        | —                                                                         | Unaligned 3 and Blindsight 3 in the same subset | Either as a universal type cue                                 | Hold both for a narrower group.                                                                  |
| Undead (19)      | Evil 18, Darkvision 16                                                    | —                                               | A specific evil alignment                                      | All three evil alignments and Darkvision                                                         |

**Why these calls matter**

- The Ghost is Neutral. The remaining Undead split across Lawful Evil (6), Neutral Evil (7) and Chaotic Evil (5). Offer those three actual choices, with no preselection. The same reasoning applies to good Celestials and evil Fiends.
- Plant splits neatly. Shambling Mound, Shrieker Fungus and Violet Fungus are Unaligned with Blindsight. Awakened Shrub, Awakened Tree and Treant have alignments. Among Monstrosities, 17 of 20 records with blank language text are Unaligned versus 0 of 17 with language text. An unfinished Languages field cannot tell us which group the author intends. Avoid a live rule based on blank fields.
- Darkvision occurs in 202/331 records, Perception in 181/331 and Stealth in 122/331. Fey Stealth (67% versus 37% overall) is more informative than Beast Perception (57% versus 55%). Use prevalence and distinctiveness together.
- Forty Dragons are ten colors or metals at four ages. Counting each line once and the other five Dragons individually gives Darkvision 15/15, Perception 13/15, Stealth and Blindsight 12/15 each, breath 12/15 and flight 12/15. Dragon Turtle and Half-Dragon have breath too. Kobold Warrior, Pseudodragon and Wyvern lack it. The feature survives the family check. Range varies (32 at 120 feet, 13 at 60 feet), and flight requires a speed choice. Keep numeric mechanics with the author.
- Open5e collapses all 26 Humanoids to Small. The PDF has 26 Medium or Small Humanoid headers including five with class qualifiers. The Giant choice is a different pattern, six Huge and three Large among ten individual stat blocks. Neither case warrants silently adding both sizes. The largest selected size affects Hit Dice.

### Language affinities

Keep the current seven mappings and their existing behavior. Explicit language mentions include comprehension. A mention alone cannot establish speech, telepathy or a dialect. Multiple languages are alternatives the author can select independently.

| Creature type | Affinity and evidence                                   | Conviction and decision                                                                                                                 |
| ------------- | ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Dragon        | Draconic 44/45 including one comprehension-only entry   | High, keep                                                                                                                              |
| Elemental     | Primordial 17/17 across dialects                        | High, keep the parent language                                                                                                          |
| Giant         | Giant 9/10                                              | High, keep                                                                                                                              |
| Celestial     | Celestial named 9/13, remaining four list All           | High, keep                                                                                                                              |
| Fiend         | Abyssal 14/29, Infernal 16/29, either 26/29             | High for the pair, medium individually. Keep both without picking one.                                                                  |
| Aberration    | Deep Speech 3/9, including one comprehension-only entry | Medium as a distinctive association, weak coverage. Retain the existing affinity.                                                       |
| Fey           | Sylvan 6/15, Goblin 8/15                                | Medium for Sylvan. Keep it. Goblin is concentrated in related entries, so hold it.                                                      |
| Humanoid      | Common 26/26                                            | High in this sample, low as species-independent campaign guidance. Preserve the vocabulary form's explicit policy of leaving this open. |
| Undead        | Common 15/19 including comprehension-only entries       | Low as an intrinsic affinity. Leave open with Beast, Construct, Monstrosity, Ooze and Plant.                                            |

No automatic addition of Common, including for Dragons (33/45). Campaigns can opt in. Keep existing language recommendations visible as suggestions even where language proficiency needs further author choices.

### Additional candidates and discouragement

**Possible later fields.** Poison damage immunity and immunity to the Poisoned condition each appear in 17/19 Undead and 9/10 Constructs (high), 12/17 Elementals and 19/29 Fiends (medium). Exhaustion immunity appears in 17/19 Undead (high). These warrant a separate defense-field review. Keep damage and condition choices independent. Flight is a medium candidate for Dragons and Celestials. Multiattack appears on 42/45 Dragons and 23/29 Fiends but depends on the attacks being built. Hold it until acquisition can use that context.

**Defer negative recommendations.** Confidence in a type-wide Dragon equipment warning is low. The PDF lists three daggers for the Kobold Warrior, a Small Dragon (p. 302). Open5e lacks dependable Gear coverage, so there is no measured armor absence rate here. A natural attack is also different from a carried weapon. The key concern is that type alone provides weaker evidence than a deliberate equipment or proficiency choice.

If campaigns later request this, trial one collapsed, opt-in equipment section with two categories, worn armor and wielded manufactured weapons. Default both off. Show at most one quiet note after a matching equip action, never on every option or on opening an existing monster. Exclude inventory-only items, natural attacks and natural armor. Suppress the note for explicit matching proficiency. Never block save, remove gear, hide choices or suppress the existing equipment ↔ proficiency recommendations. Avoid a general negative list for every field.

## Architecture

### One vocabulary owner

The existing [creature type seed](../../../../../../../packages/catalog/src/vocabulary/data/srd-cc-5.2.1/creature-types.json) and [creature type contract](../../../../../../../packages/contracts/src/rpg/vocab/creature-type.ts) already own language affinities. Keep `languageAffinities` as the sole language source. Add one optional `monsterRecommendations` object for the other fields. A resolved Dragon would look like this (illustrative subset).

```json
{
  "id": "dragon",
  "languageAffinities": ["draconic"],
  "monsterRecommendations": {
    "senseIds": ["darkvision", "blindsight"],
    "skillRefs": ["perception", "stealth"],
    "actionFamilies": [{ "definitionId": "save", "familyId": "breath-weapon" }]
  }
}
```

- In `@rpg/contracts`, define a strict Zod object with optional unique arrays. Add `alignments` from the full monster alignment schema and `sizeIds` from size vocabulary. Use the existing sense ID and monster skill reference contracts. Resolve skill slugs through the same campaign catalog as monster proficiency entries. Scope action families to monster Actions and validate definition and family together against registered offers. Persist neither menu IDs nor dashboard labels.
- Share this shape across creature type seeds, vocabulary create/update inputs, system patches, campaign entries and resolved options. Avoid a circular import from generic vocabulary schemas back through creature type. Keep the shared metadata schema at a dependency level both can import. Reject metadata on other sets. Regenerate the creature type JSON schema and validate all seed references at catalog load.
- Keep evidence, conviction and prevalence in the document. Campaign authors choose values directly. Avoid weights, predicate builders, a second language list and any per-monster copy of suggestions.

### Campaign editing and resolution

1. Extend the existing Game Terms [entry fields](../../../game-terms/lib/vocabulary/vocabulary-entry-sheet-fields.lib.ts) and [vocabulary form mapping](../../../vocabulary/lib/vocabulary-entry-sheet.lib.ts) for creature types only. Group Languages, Alignments, Sizes, Senses, Skills and Action families under **Monster recommendations**. Use schema-driven multi-select controls with canonical labels. Explain that each choice is suggested independently. Show selected chips, a clear action and per-field reset to system values for system entries. Custom types start empty. Keep overview and detail edit entry points equivalent.
2. Follow the [language patch semantics](../../../../../../../apps/api/src/features/vocabulary/lib/creature-type-language-affinities.lib.ts) per field. Missing input preserves the current patch. Missing stored override inherits the seed. An explicit empty array clears seeded suggestions. Submitting the seed set removes only that override, ignoring order. Drop an empty patch container. Preserve sibling edits and unrelated metadata. For custom types store submitted sets directly. Avoid serializing unloaded controls as empty arrays.
3. Carry values through controller validation, vocabulary service, campaign ruleset patch persistence and [resolution](../../../../../../../apps/api/src/features/vocabulary/lib/resolve-vocabulary.ts). Validate active sizes and senses like languages. Extend vocabulary usage references for disable/delete checks. Validate visible skill references through the catalog and action offers through their registration owner. Report invalid selections and failed writes in the sheet, retain edits and expose stale references for repair. Refresh resolved queries after success.
4. Extend [buildCreatureTypeVocabulary](../../../vocabulary/lib/sets/creature-types.ts) with a recommendation lookup keyed by type ID alongside the language map. Both seed-only and campaign contexts use this builder. Keep `ContentFormCtx` as the data path. Never fall back to seed suggestions over a cleared campaign field. Keep species, character, naming and NPC consumers on their existing semantics.

### Monster editor integration

Use the [field recommendation pipeline](../../../../../../../packages/ui/docs/forms.md#field-recommendations). The feature owns eligibility and actions. Shared UI owns placement and accessibility. Resolve against the current active type, ready catalogs, selected values and the field's real available options. Deduplicate by canonical identity. Recheck on click. Hide unresolved suggestions during loading or failure while preserving existing errors.

| Surface                  | Behavior and owner                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Languages                | Preserve [the current hook](../lib/creature-details/monster-language-add-field.lib.ts), affinity-first options and metadata. [Single quick-add](../../../../lib/forms/recommendations/resolve-single-field-recommendation.lib.ts) requires an empty selection and exactly one configured, available ID. Two configured IDs with one disabled still give no quick-add.                                                                                                                                 |
| Alignment and base sizes | [Identity](../lib/form/monster-form-fields.tsx) uses select and chips. Dynamic recommendation config currently lives on combobox. Extend that shared config and renderer resolution to select/chips using the same field band and watched dependencies. Offer a single action or a group of alternatives only while empty. No bulk action. Keep size rank order and existing HP derivation. Leave species and alternate-form overrides alone.                                                         |
| Senses and skills        | Use the [sense slot](../components/form/slots/creature-details/senses.slot.tsx) and [skill add handler](../hooks/use-monster-creature-details-skills-slot.ts). Show remaining choices with the existing group pattern for multiple recommendations, even after one is added. Reuse normal range editing and skill rank defaults. Never infer expertise, modifiers or a fixed range.                                                                                                                   |
| Actions                  | In the Actions collection use the existing group view and [acquisition menu](../lib/actions/acquisition/monster-action-acquisition.ts). Offer “Choose Breath Weapon” to open the existing family choices, including generic and preset paths. Only mount when the section actually offers that family. Suppress a matching existing family or recognized member. Preserve manual access for a second breath. Avoid name matching, generated damage and changes to bonus, legendary or reaction menus. |

Use a single consistent source label such as “Recommended for Dragon”. For multiple candidates use the existing group without bulk add. Where a multi-choice field has one remaining item, keep its group semantics. Do not weaken the single-field helper to obtain that behavior. Watch type, field selection and option availability in create and edit. Applying a choice uses the normal dirty and validation path. Ignoring it has no persisted effect.

## Implementation sequence and planned verification

1. **Round-trip the metadata and prove one vertical path with Senses.** Test seed load, custom type creation, campaign override, clear, reset, unrelated edits, rejected references, failed writes and reload. Change Dragon in the vocabulary form and confirm the actual monster sense control responds in that campaign only. Verify a manual range survives a type change and save.
2. **Wire Identity, Skills and Languages.** Test empty, populated, disabled and loading states, multiple alternatives, keyboard operation, changing type, removing a choice, and reopening saved monsters. Check HP after explicit size selection, derived Perception after a skill addition, Fiend language ordering and unchanged single-add behavior. Exercise the shared select/chips renderers with and without recommendations.
3. **Connect action families and verify the full seed matrix.** Exercise generic and preset breath acquisition, cancellation, existing members, unsupported sections and custom campaign edits. Check alternate forms, equipment recommendations and non-monster vocabulary consumers for regressions. Confirm suggestions alone never change a saved payload or publish eligibility.

Defense, movement and discouragement are separate optional decisions. The sequence above is proposed work. No implementation or acceptance run is claimed.

### Reproducing the counts

Follow pagination on the linked query, require every document key to equal `srd-2024`, deduplicate by creature key and group by `type.name`. This response returned all 331 in one page. Count each creature once per candidate. Use explicit `skill_bonuses` keys, positive special sense ranges, movement speeds, action names containing “Breath” in Actions, and the separate damage and condition immunity arrays. Read `languages.as_string` before telepathy clauses, including dialect labels and comprehension. Group good and evil by the final alignment word. Check multi-size headers against the PDF. These are descriptive counts, with no claim that the API exhausts the PDF or matches the app's seeded monster subset.
