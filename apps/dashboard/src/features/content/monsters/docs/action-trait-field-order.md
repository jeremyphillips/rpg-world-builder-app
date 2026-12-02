# Monster action and trait field order

Detail bodies are assembled in the field composers, not in the master-detail shell. Identity (name, kind, section) stays on the header.

Regions, in order. An empty region renders nothing.

1. **Source** — a concrete reference. Today this is only a weapon's equipment select.
2. **Preview** — read-only attack summary, multiattack stat-block sentence, spellcasting stat-block sentence, or trait sentence.
3. **Advisory** — `monsterFormAdvisoryDisplay()` for the selected row.
4. **Primary prose** — Rules text on `kind: 'special'` and `kind: 'custom'` rows. Save mechanics use a dedicated row (`kind: 'save'` on actions; `kind: 'save'` traits on monsters).
5. **Mechanics** — trigger, usage, configuration, saving-throw envelope (save actions, Death Burst, `kind: 'save'` traits), primary damage, and secondary effects. Shape-Shift puts equipment and the prerequisite in this region. Spellcasting keeps its action-level limit after omitted components. Per-spell limits stay inside each spell row.
6. **Supplemental prose** — optional Additional details. The editor stays in this position when the disclosure is open.

**Available in** follows the advisory when the row schema includes `onlyInFormIds`. The slot always inserts for eligible kinds; the control renders only when more than one restriction-eligible form exists or the row already stores `onlyInFormIds`. All forms leaves that key absent. Selected forms stores ids in defined-form list order (the same order as the Shape-shifting defined-forms master-detail list). Shape-Shift omits the control. Preset traits do not carry the field.

Casting ability is mechanics. It does not belong in Source.

Save actions keep one Saving Throw group. Inside it, order is: save ability and DC, targeting, **Failed save** (one ordered effect list, then repeat save), **Successful save** (one ordered effect list), optional **Failure or Success** (shared outcome), then **Turn limit**. Turn limit is the presence of `onceUntilNextTurn`. Global turn-limit disclosure is omitted on save actions because it lives on this tail. Death Burst trait saves follow the same failed/success/shared outcome shape.

Failed save is an ordered list of Damage, Condition, and Note rows. Each Damage row is the editor of its `resolution.effects` definition. Adding Damage creates that definition, a full reference on the failed save, and a success reference that defaults to no damage. Successful save shows those references: a read-only roll and type, plus a damage amount (No damage, Half damage, or Full damage). Those rows are not added or removed on their own. Removing the failed-save Damage row removes the definition and every reference to it. When another outcome uses the same id, the row says the definition is shared. Monster menus do not offer healing.

Repeat save is always available under **Failed save** on structured save surfaces (monster saving-throw actions, Death Burst, and monster/species `kind: 'save'` traits). Compose the failed-save body only through `structuredFailedSaveSubsectionFields` in `repeat-save-authoring-fields.tsx` — hosts must not interleave first-tier outcome arrays with repeat mechanics manually.

When repeat is **off**: first-tier outcome effects, then **Repeat save** add.

When repeat is **on**: **First failure** (field-scale group wrapping the same first-tier effects), optional eligibility note, **Remove repeat save** (row-scoped slot so trait saves get the correct prefix), then **Second failure** (field-scale group with second-tier effects). Tier legends are omitted while repeat is off.

Opening repeat writes the fixed end-of-next-turn timing. Eligibility is an optional note on that shell. Recurring saves stay note effects.

Do not apply this order to species traits or class features. Their descriptions are the primary authored content, and grant summaries are a different region.

Form designation and the Defined forms master-detail editor live in Creature Details,
outside action and trait detail-body ordering. Shape-Shift only authors its action-local
equipment and prerequisite fields here; its destinations and return identity come from
the shared Shape-shifting configuration.
