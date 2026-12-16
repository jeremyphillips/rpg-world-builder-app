# Field types

Reference for specialized `<Form>` field configs beyond basic text/number/select. Config
shapes: [`field-config/`](../../src/form/field-config/) (layered modules; barrel at
[`index.ts`](../../src/form/field-config/index.ts)). Runnable examples: Storybook
`Forms/*` and `FieldRow/*`.

## Standard leaf types (brief)

| `type`             | Value     | Notes                                                                                             |
| ------------------ | --------- | ------------------------------------------------------------------------------------------------- |
| `text`             | `string`  | Optional `inputType`, `autoComplete`                                                              |
| `textSuggestions`  | `string`  | Free entry with inline advisory suggestions; optional `optionalDisclosure`                        |
| `number`           | `number`  | `min`/`max` for Zod only; `digits`, `inputWidth`                                                  |
| `textarea`         | `string`  | `rows`, optional `optionalDisclosure`                                                             |
| `select`           | `string`  | `options`, optional `optionalDisclosure`                                                          |
| `select`           | `string`  | Flat or grouped options; `optionAvailability`; `presentation.readOnlyWhen`; `presentation.change` |
| `radio`            | `string`  | `orientation`, `labelHidden`                                                                      |
| `segmentedControl` | `string`  | `interactivity` for mounted-but-disabled; `defaultValue`                                          |
| `radioCard`        | `string`  | Card-style options with `meta` / `badge`                                                          |
| `checkbox`         | `boolean` | Alias of `boolean` (plain `CheckboxOption` + option typography)                                   |
| `boolean`          | `boolean` | Single checkbox — plain default; `shell: 'outlined'` for pill; `tone` for checked indicator       |
| `switch`           | `boolean` | `labelPosition`: `inline`, `above`, `settings`                                                    |
| `select`           | `string`  | `labelPosition`: `inline`, `above`, `settings`                                                    |
| `file`             | `File[]`  | `accept`, `multiple`, `maxFiles`, `maxSize`                                                       |

`select` and `combobox` fields default to `Choose {label}…` when `placeholder` is omitted.
Multi-select chips/combobox fields with `min` / `max` also derive constraint hints from the
shared copy resolver unless an explicit `hint` is provided.

#### Select option trailing (`FieldOption.trailing`)

Select options may carry display-only trailing metadata rendered in the dropdown row and
on the closed trigger:

```ts
{
  label: 'Intelligence',
  value: 'int',
  trailing: { text: 'DC 15', variant: 'strong' },
}
```

`variant` is `strong` (foreground, semibold weight) or `quiet` (default, muted supporting).
`disabledReason` stays separate and takes precedence when an option is disabled. Combobox
fields ignore `trailing` until a later mapping; do not persist trailing text in form values.

### Text suggestions (`textSuggestions`)

Advisory-only text field: persisted value is always a plain string, free entry is valid,
and suggestions never affect validation. When `suggestionsWhen` returns a non-empty list and
the trimmed value is empty, the control renders a **Recommended** row of inline suggestion
buttons beneath the input (all terms wrap naturally — no search, chevron, or dropdown). An
empty suggestion list degrades to a plain text input. Optional disclosure (`optionalDisclosure`)
owns collapsed/expanded chrome; the primitive itself is unaware of disclosure state.

Clicking a suggestion writes the exact registry term string. Display labels may title-case
for readability only.

```ts
{
  type: 'textSuggestions',
  name: 'classification.specialization',
  label: 'Specialization',
  placeholder: 'Enter specialization…',
  hint: 'Add a specialization when you want to describe a more specific kind of building.',
  suggestions: {
    dependsOn: ['classification.archetype'],
    suggestionsWhen: (values) => resolveSpecializationSuggestions(values),
  },
  optionalDisclosure: {
    addLabel: 'Add specialization',
    removeLabel: 'Remove specialization',
  },
}
```

### Select read-only presentation

When filtered options collapse to a single choice, swap the trigger for `FieldReadOnlyValue`
instead of a one-option dropdown. Value stays registered in RHF and still validates.

```ts
{
  type: 'select',
  name: 'amount',
  label: 'Amount',
  options: amountOptions,
  presentation: {
    readOnlyWhen: ({ options }) => options.length === 1,
  },
}
```

Works with `filterSelectOptions` on parent `array` configs — `readOnlyWhen` receives the
resolved flat option list after array filtering and `optionAvailability`.

### Select change presentation

When a select should read like a compact summary until the author explicitly edits it,
opt in with `presentation.change`. The `label` is only the action button text; presence
of `change` is the mode. Applies to `select` fields only.

```ts
{
  type: 'select',
  name: 'damageType',
  label: 'Damage type',
  options: damageTypeOptions,
  presentation: {
    change: { label: 'Change' },
  },
}
```

Behavior:

- A stored value with a matching option label renders as that label plus **Change** inside
  the field control band (same row track as neighboring controls).
- An empty value shows the select immediately.
- A value with no matching option (including filtered-out options) keeps the select open;
  the raw id is never shown as fake read-only text.
- `disabled` disables **Change**; the resolved label still displays. The open select
  receives `disabled` as usual.
- `readOnlyWhen` wins — when true, render read-only chrome with no **Change** (sole-option
  auto-write still applies).
- `form.reset()` reflects the reset value and clears any in-progress **Change** editing
  state.

`useController` stays mounted in both presentations so `shouldUnregister` does not drop
the value when the trigger is hidden.

## Derived metadata (`derivedMeta`)

Information resolved from the current selected value — distinct from **hint** (author
guidance) and **validation** (errors). Rendered below the control via `FieldLayout`.

**Invariant:** derived metadata is informational only. It must never participate in form
values, dirty state, validation, or serialization.

```ts
{
  type: 'combobox',
  name: 'classification.archetype',
  label: 'Archetype',
  options: archetypeOptions,
  derivedMeta: {
    reserveSpace: true,
    dependsOn: ['classification.archetype'],
    metaWhen: (values) => {
      const archetype = values['classification.archetype']
      if (typeof archetype !== 'string') return undefined
      return {
        rows: [{ label: 'Typical uses', value: formatArchetypeFunctions(archetype) }],
      }
    },
  },
}
```

- **`rows`** — label/value pairs; v1 uses the same single-line row chrome for every row.
- **`reserveSpace: true`** — reserves **one metadata line** so empty → populated does not
  shift layout. Does not reserve multi-line or multi-row height.
- **`optionsResolve`** — dynamic select options from watched values; returned options replace
  a static `options` list (use to exclude values that would be semantic no-ops). Select
  `optionsWhen` may return groups. Schema selects keep those group labels. Combobox
  options stay flat.
- **Row alignment** — when any sibling in a `kind: 'row'` uses `reserveSpace`, the row
  defaults to `align: 'start'` (`items-start`) so sibling controls stay top-aligned while
  metadata extends below one field. Override with `RowConfig.align` when needed.
- **Accessibility** — when no error is present, `aria-describedby` may reference both hint
  and derived-metadata ids. Errors still take exclusive precedence.

## Optional disclosure (`optionalDisclosure`)

Collapses empty optional fields behind an add or override control. `intent` is `add` or
`override`. `resolveOptionalDisclosureActions` owns the default visible label, accessible name,
and `ActionIcon` verb. Leaf renderers call `optionalDisclosureLeafActions`; optional groups call
the same resolver with the group heading.

**Ownership (Phase 6):** Field composition owns regions; family binders own RHF and validation;
presence owns collapsed/open chrome and requests seed/clear through binder APIs; control
adapters never read `optionalDisclosure`. Full map and binding×lifecycle table:
[optional-disclosure-ownership.md](./optional-disclosure-ownership.md). Every compatible leaf
kind registers through `renderRegisteredField` (or `JoinedPairFieldRenderer` for joined pairs):
`useValueCommands` applies seed/clear on the binder `onChange`, and `buildFieldPresenceRegions`
supplies collapsed/open chrome — combination `OptionalDisclosure*FieldRenderer` entrypoints are
eliminated (enforced in `optional-disclosure-pilot-architecture.guard.test.ts`).

**Compatible leaf kinds:** one declaration in
[`optional-disclosure-compatibility.lib.ts`](../../src/form/field-config/optional-disclosure-compatibility.lib.ts)
— `text`, `textSuggestions`, `textarea`, `richtext`, `select`, `combobox`, `number` (only
`control: 'stepper'`), `rollValue`, `joinedPair`. Dev guards and `FieldRenderer` dispatch read
that module only; it is not a lifecycle registry (no seed/clear tokens). `chips` and plain
`number` inputs are excluded.

**Presentation contract** (shared across leaf fields and `kind: 'group'`):

- The **label** (or group legend) is the default action subject. Use **`actionSubject`** when
  the displayed label is not a good noun phrase for generated copy (for example legend
  `Recharges on` with action subject `recharge`). Does not change visible field or legend text.
- **`labeled: true`** shows the verb only (`Add`, `Override`, `Remove`, `Clear override`) because
  the label is already visible. The accessible name is still `Add ${subject}` or
  `Override ${subject}`.
- **`addLabel` / `removeLabel`**, when set, replace both the visible text and the accessible name.
  The resolver does not append the subject to an explicit phrase. Reserve these for semantic
  exceptions (`Omit components` / `Restore components`, contextual resets like `Use base movement`).
- **`confirmBeforeClear`** copy is authored independently — do not derive headlines from action
  button labels.
- **`summary`** communicates the effective or inherited value while collapsed (and under the
  header when open in labeled mode). Inherited override copy uses 15px (`--text-md`): a muted
  leading segment (`Inherits ·` / `Inherits:`) and a foreground value segment (normal weight) —
  same SSOT as
  `sourcePreview`.
- **`sourcePreview`** is a read-only inherited source block shown only while open. It shares
  `summary`'s `dependsOn` watch in the roll renderer and optional group body. `resolve` returns
  `{ label, text } | undefined`; undefined leaves no gap. It does not write form state. The UI
  renders `label` and `text` on one inline line with a colon (same anatomy as collapsed `summary`).
  **Open optional groups:** source preview belongs to the disclosure heading/anatomy region, not
  section field rhythm. Field-scale legend and heading chrome use **`FormHeadingRow`**; spacing from
  the heading cluster to the first body sibling follows **`--field-region-gap`** on the fieldset
  anatomy stack (`headingScale: 'field'`). Structural section/subsection groups use
  **`--form-heading-gap`** on the body wrapper instead — see
  [heading-hierarchy.md](./heading-hierarchy.md). When a preview renders, preview→editor uses field
  anatomy stack; nested editor fields keep `fieldStackRhythmVariants` inside that stack.
- Header actions use the optional-disclosure **text** button (`OptionalDisclosureAction`).
  Inline with a visible label or legend (`labeled: true`, open header row, open group
  `legendAction`): `xs`. Standalone collapsed add (action-only control band): `sm` in compact
  sections, comfortable `default` text geometry in comfortable sections. `add` uses `ActionIcon`
  `add` (plus). `override` uses `edit` (pencil). The open action uses `clear` (x).
- With **`labeled: true`**, the header action stays on the label row in both collapsed and open
  states; the summary sits on the line below.

Optional **groups** always render `FieldGroup`; collapsed and open legend chrome and seed/clear
go through `useGroupFieldPresenceCommands` — [forms.md](./forms.md#optional-disclosure-structure).

All compatible leaf kinds route through `renderRegisteredField` / `JoinedPairFieldRenderer` with
`useValueCommands` on the binder — not combination renderers. `chips` is intentionally excluded
from the compatibility declaration — multivalue size overrides stay always visible.

**Lifecycle split:** `rollValue` opens while its object is present. Scalar fields (`text`,
`select`, …) use `manualOpen` until a meaningful value is stored. Losing `manualOpen` on
remount while the value is still empty is expected. Only populated scalar values must survive
remount and clear back to an absent selection.

`rollValue` treats the roll object as present even when dice or flat are incomplete.
Add calls `seedWhen` and writes that value. Remove unsets the whole object. Set
`labeled` to keep the section label and a `summary` line visible while collapsed.
`addDisabled` disables only the add action. **`addGate`** watches `dependsOn` fields and
disables the add action while collapsed when `disabledWhen` is true; optional
`disabledReasonWhen` renders caption copy under the add control (for example when another field
must be chosen first). Dice defaults are not written for a `rollValue` that uses
`optionalDisclosure`.

```ts
{
  type: 'textarea',
  name: 'note',
  label: 'Additional behavior',
  placeholder: 'Describe behavior not modeled above...',
  optionalDisclosure: {
    intent: 'add',
    actionSubject: 'additional behavior',
    expandWhenPopulated: true,
    confirmBeforeClear: {
      headline: 'Remove additional behavior?',
      description: 'This will clear the note you entered.',
      confirmLabel: 'Remove',
    },
  },
}
```

### Optional disclosure action naming

Prefer **short, predictable action labels**. Most disclosures should use generated labels rather
than custom action copy.

- **Labeled fields:** Use minimal visible actions (`Add`, `Remove`, `Override`, `Clear override`).
  Accessible names must still identify the field.
- **Action-only fields:** Use a verb plus a concise subject (`Add recharge`, `Remove recharge`).
  The action must make sense without a separate visible label.
- **Subjects:** Prefer short noun phrases, typically one or two words. Use `actionSubject` when the
  field label or legend is not a good action phrase.
- **Intent:** Use `add` for optional content the schema does not yet store. Use `override` when
  clearing restores a non-authored value — an inherited field, catalog default, or **resolved**
  effective value (for example spell cast level: undefined in the form still resolves to the spell's
  level until the author explicitly sets `castAtLevel`).
- **Custom labels:** Reserve for operations whose meaning cannot be expressed with default verbs.
  Spell cast level uses `Set cast level` / `Use default level` because override describes replacing
  that resolved default, not adding a value where none exists.

Avoid repeating context already established by a nearby heading. Use sentence case, preserve
meaningful domain terminology, and keep paired actions consistent. Before adding custom labels,
check whether `actionSubject` or a better label would let the resolver generate both actions.
Never sacrifice a clear accessible name to make an action visually shorter.

- **`confirmBeforeClear`** (optional) — when removing populated content via the disclosure
  **Remove** action, prompts before clearing. Same config shape as
  `DependentConfig.confirmBeforeClear`. Absent by default.
- **Incompatible with `required: true`** — optional disclosure is for schema-optional
  fields only; dev builds log when both are set.
- **Collapsed fields unmount** — empty values take no vertical space; populated values stay
  expanded by default.
- Outside `<Form>` schema renderers, do not reintroduce a parallel disclosure shell — use
  `renderRegisteredField` (or `JoinedPairFieldRenderer`) so presence chrome stays on the binder
  path. In anatomy rows, hoisted hints/errors render on the disclosure message track (not nested
  under the inner control). Joined-pair
  optional fields use `JoinedPairFieldForm` on `JoinedPairFieldRenderer` (same shell as standard
  joined pairs).

## Rich text (`richtext`)

- Value: **sanitized HTML string** (Tiptap).
- Default marks: bold, italic, lists, hard breaks.
- **Opt-in:** `linkable` (internal/external link picker), `codeBlocks` (inline + fenced code),
  `tables` (structured table embed blocks + Table toolbar button; host registers via
  `RichTextTableEmbedHostRegistrar`).
- Table embed HTML: `<div data-rpg-table-id="{id}"></div>`. Referenced ids are extracted with
  `extractTableEmbedIds(html)` (sanitized DOM walk — not regex).
- Internal links: pass `internalLinkOptions`, optional `contentTypeOptions` from the app.
- Storage: `href` + `data-content-type`, `data-content-id`, `data-content-title`, optional
  `data-link-kind` (`detail` | `overview` | `external`).
- **Render rule:** always `RichTextContent` or `sanitizeHtml` — never raw editor HTML.

```tsx
import { RichTextContent } from '@rpg/ui'
;<RichTextContent html={trait.description} size="md" tone="muted" />
```

Prefer `richtext` for WYSIWYG + catalog links. Prefer `markdown` when storing plain markdown.

## Markdown (`markdown`)

- Plain markdown string, no HTML at save. Write tab + GFM preview.
- Config: `rows`, `placeholder`.

## JSON (`json`)

- Monospace string; `JSON.parse` on blur. Optional `example` → "Insert example" button.

## Chips (`chips`)

Pill toggles from a fixed option set.

```ts
{ type: 'chips', name: 'playStyle', label: 'Play Style', multiple: true, options: [...] }
{ type: 'chips', name: 'difficulty', label: 'Difficulty', multiple: false, options: [...] }
```

Optional `introText` renders visible lead-in copy above the chip row when the field
`label` stays sr-only or concise — it does not replace the legend accessible name.
Hint copy remains supporting description via `hint`.

- `multiple: true` (default) → `string[]`, `role="checkbox"`.
- `multiple: false` → `string`, `role="radio"`.
- `chipSize` defaults to field `size`.

## Inline sentence (`inlineSentence`)

Composable inline prose + bound controls. Each bound segment declares its own RHF path via
`name`. Use `digits` on number/select segments for short fixed-width values; use segment
`width` (intrinsic tokens) for prose-length select labels. Field-level `width` controls
column layout in the form stack.

```ts
// Select-only: "Granted at [When feature is gained ▾]" / "Granted at [at level 4 ▾]"
{
  type: 'inlineSentence',
  name: 'unlockLevel',
  label: 'Granted at',
  labelVisibility: 'srOnly',
  segments: [
    { kind: 'text', value: 'Granted at', tone: 'label' },
    {
      kind: 'select',
      name: 'unlockLevel',
      options: unlockLevelOptions,
      width: 'lg',
      defaultValue: GRANT_DEFAULT_UNLOCK_LEVEL,
    },
  ],
}

// Number + trailing select
{
  type: 'inlineSentence',
  name: 'choose',
  label: 'Equipment choice',
  labelVisibility: 'srOnly',
  segments: [
    { kind: 'text', value: 'Character chooses', tone: 'label' },
    { kind: 'number', name: 'choose', min: 1, digits: 1, defaultValue: 1 },
    { kind: 'text', value: 'item(s) from', tone: 'label' },
    {
      kind: 'select',
      name: 'poolSource',
      options: poolSourceOptions,
      width: 'xl',
      defaultValue: 'filtered',
      ariaLabel: 'Pool source',
    },
  ],
}

// Inline count + chips below (class skill proficiencies)
{
  type: 'inlineSentence',
  name: 'proficiencies.skills.from',
  label: 'Skill proficiencies',
  segments: [
    { kind: 'text', value: 'Character chooses', tone: 'label' },
    { kind: 'number', name: 'proficiencies.skills.choose', min: 0, max: 18 },
    { kind: 'text', value: 'Skill Proficiencies from:', tone: 'label' },
  ],
  below: {
    kind: 'chips',
    name: 'proficiencies.skills.from',
    options: skillOptions,
  },
}

// Number + fixed unit label (walk speed, weapon range, …)
feetInputUnitField('speed.walk', 'Walk speed')
```

Segment kinds:

| Kind         | RHF value | Notes                                                              |
| ------------ | --------- | ------------------------------------------------------------------ |
| `text`       | —         | Prose fragment; `tone`: `prose` (default) or `label` (same weight) |
| `number`     | `number`  | `min`, `max`, `digits`, `defaultValue`                             |
| `select`     | `string`  | Flat or grouped `options`; `digits` or segment `width`             |
| `joinedPair` | varies    | Two-segment joined chrome — see below                              |

Optional `below.kind: 'chips'` renders a chip row under the sentence (same fieldset).

### Joined pair segment (`joinedPair`)

Two-segment joined chrome for value + unit controls. Uses **start / end occupants** — not
`value` / `suffix`. Allowed compositions:

- `select` + `label` — enumerated value, fixed unit (species movement: `[30 ▾][ft.]`)
- `select` + `select` — both value and unit are choices (`[30 ▾][ft. ▾]`)
- `number` + `select` — arbitrary numeric value with unit select

Select occupants may use homogeneous numeric or string option values. Numeric options persist
as numbers via the shared typed select adapter (`n:` / `s:` Radix keys) — not string coercion.

State ownership:

- Group label / `required` / `disabled` → parent `inlineSentence` field
- Validation → occupant Zod paths (`start.name`, optional `end.name` when end is `select`)
- `aria-invalid` → failing occupant; error message → shared sentence error slot
- `label` end occupants have no RHF path

Optional `label` + `labelVisibility: 'visible'` stack a field label above the pair (e.g.
species movement Speed above `[30 ▾][ft.]` while the sentence legend stays sr-only).

```ts
{
  kind: 'joinedPair',
  label: 'Speed',
  labelVisibility: 'visible',
  ariaLabel: 'Speed',
  start: {
    kind: 'select',
    name: 'feet',
    options: MOVEMENT_SPEED_FEET.map((feet) => ({ value: feet, label: String(feet) })),
    defaultValue: 30,
    digits: 3,
    ariaLabel: 'Speed value',
  },
  end: {
    kind: 'label',
    text: 'ft.',
    ariaLabel: 'Speed unit',
  },
}
```

Standalone `type: 'joinedPair'` fields bind RHF paths through occupant `name` values only — no
wrapper `name`. Optional `controlId` sets control id segments when they must differ from the
primary bound path. Arbitrary numeric authoring with optional unit select remains `inputSelect`.

Select occupants may set **`optionsResolve`** (`dependsOn` + `optionsWhen`) to replace the
static `options` list at render time. Stored amounts that are not in the resolved list remain
visible in the select (same contract as `allowCustom` distance authoring).

### Deprecated inline composites

These still render (they delegate to `inlineSentence`) but prefer migrating configs:

| Legacy type         | Replacement                                        |
| ------------------- | -------------------------------------------------- |
| `chooseFromChips`   | `inlineSentence` + `below: { kind: 'chips', … }`   |
| `inlineChooseCount` | `inlineSentence` with `number` / `select` segments |

## Input select (`inputSelect`)

Nested `{ valueKey, unitKey }` for multi-unit enums. Single unit: `fixedUnit` + `unitValue`.

```ts
{
  type: 'inputSelect',
  name: 'weight',
  label: 'Weight',
  inputType: 'number',
  valueKey: 'value',
  unitKey: 'unit',
  fixedUnit: 'lb.',
  unitValue: 'lb',
  min: 0,
  formatGrouped: true,
}
```

`valueDigitsDependsOn` + `valueDigitsLookup` when width tracks another field.

## Combobox (`combobox`)

Searchable dropdown for large lists (catalog refs).

```ts
{ type: 'combobox', name: 'proficiencyWeapons', label: 'Weapon proficiencies',
  multiple: true, options: weapons, placeholder: 'Choose weapons…' }
```

- Filter matches `label`, `description`, `value`.
- Multi: removable badges; `renderSelectedItem` for custom previews.
- Stale selected values stay visible when missing from `options`.
- `resolveFilteredOptions(options, query, selected)` — optional custom filter/rank for large
  vocabularies (e.g. building archetype Model E precedence). Selected values must remain
  visible when set, matching the default `filterOptions` contract.
- `enableSearch: false` — omits the panel search row; keyboard navigation targets the listbox
  (short closed vocabularies such as damage defenses).
- `optionAvailability` — same `enabledWhen` contract as `select` / `chips`; merges with static
  `option.disabled`. Pair with `FieldOption.disabledReason` (or `optionsResolve`) when disabled
  options should explain why in the panel end slot.

### Panel filters (`filterSelects`)

Toolbar dimensions use `filterSelects` (static) or `filterSelectsResolve` (dynamic). Option rows
carry matching slugs in `filterValues` (keyed by each dimension’s `filterKey`). Dashboard
equipment options: see [equipment-filter-surfaces.md](../../../../apps/dashboard/docs/equipment-filter-surfaces.md)
(`resolveEquipmentComboboxFilterValues` — not overview or picker filter state).

- **All / reset:** filtering uses `FilterDimensionValue = string | undefined`. `undefined` means
  unrestricted for that dimension. The renderer injects the All menu row; config `options` list
  **concrete slugs only**.
- **Resolve order:** `optionsResolve` → `filterSelectsResolve` → reconcile active dimension state →
  render toolbar → `composeComboboxResolveFilteredOptions`.
- **Dynamic dimensions:** stable `filterKey` per dimension; invalid slugs reset to `defaultValue`
  or `undefined`; removed dimensions drop from reconciled state.
- **Array `filterSelect`:** unrelated cross-row select disabling on parent `array` configs — same
  name, different feature (see [array-field-authoring.md](./array-field-authoring.md)).

## Level range (`levelRange`)

Inline min/max level selects joined by a connector (`1 through 20`). Uses sibling paths
`minName` / `maxName` (defaults `name` + `maxLevel`). Kept separate from `inlineSentence`
because array rows cascade adjacent tier boundaries.

## Dice formula (`diceFormula`)

XdY + optional tail operand (flat modifier or multiplier). Modes: `none` | `optional` | `required`.
Storybook: `Forms/DiceFormulaField`, `Recipes/DiceNotation`.

| Prop                  | Default      | Notes                                                                              |
| --------------------- | ------------ | ---------------------------------------------------------------------------------- |
| `modifierOperators`   | `['+', '-']` | Single entry renders a static glyph (no operator select)                           |
| `modifierAmountLabel` | `"Modifier"` | sr-only label for the tail amount (e.g. `"Multiplier"`)                            |
| `currencyUnit`        | —            | Optional `{ name?, options, defaultValue }` — sibling select after the tail amount |

Examples:

```ts
{ type: 'diceFormula', modifierMode: 'optional', modifierOperators: ['+', '-'] }
{ type: 'diceFormula', modifierMode: 'required', modifierOperators: ['×'], modifierMin: 1, modifierAmountLabel: 'Multiplier' }
```

## Editable grid (`editableGrid`)

Fixed-row table; value `Record<columnKey, (number | null)[]>`.

```ts
{
  type: 'editableGrid',
  name: 'spellcasting.progressionTable',
  label: 'Spell progression',
  rowCount: 20,
  columns: [
    { key: 'cantrips', label: 'Cantrips', control: 'select', min: 1, max: 6 },
    {
      key: 'spellsAvailable',
      label: (values) => values['spellcasting.preparation'] === 'known' ? 'Spells known' : 'Spells prepared',
      control: 'number',
      labelDependsOn: ['spellcasting.preparation'],
      visibility: { dependsOn: ['spellcasting.preparation'], visibleWhen: (v) => ... },
    },
  ],
  templates: { cantrips: [{ name: 'Full caster', values: [4, 4] }] },
}
```

- Column `visibility` hides UI but **retains** values (unlike leaf field visibility).
- Optional per-column `templates` → Load template menu.
