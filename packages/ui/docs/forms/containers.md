# Form containers

Structural items in a `fields` config: groups, rows, columns, stacks, arrays, and slots. Density
defaults: [forms hub — Form density](../forms.md#form-density).

Peer stacks (`FormRhythmStack`, group bodies) own `--form-stack-gap`. Inside a field or
field-scale group, `--field-region-gap` separates heading, control, and message. Structural
section/subsection legends use `--form-heading-gap` on the body wrapper only. Do not pass `gap-*`
or vertical margin utilities on slot `className` or form-field modules to replace those tokens —
see [forms.md — Vertical rhythm](../forms.md#vertical-rhythm-three-tokens).

## Overview

| `kind`    | Semantics                | Density boundary? | Default density | Fieldset legend |
| --------- | ------------------------ | ----------------- | --------------- | --------------- |
| `group`   | Named subsection         | yes (optional)    | inherit parent  | yes             |
| `row`     | Horizontal siblings      | no                | inherit parent  | no              |
| `columns` | Side-by-side stacks      | no                | inherit parent  | no              |
| `stack`   | Layout-only column       | no                | inherit parent  | no              |
| `array`   | `useFieldArray` list     | yes (optional)    | `compact`       | yes (`array`)   |
| `slot`    | Custom `render()` UI     | no                | inherit parent  | optional label  |
| `display` | Read-only schema content | no                | inherit parent  | no              |

Slots with `composition: 'control' | 'group' | 'content' | 'effect'` use the shared renderer
paths in [forms.md — Slot compositions](../forms.md#slot-compositions-kindslot). Unmigrated
identities must declare `composition` on every `SlotConfig`.

## Component entry files

Every form container or renderer component has **one semantically named entry file** that
matches the exported component name in kebab-case:

| Component                | Entry file                                                                                                |
| ------------------------ | --------------------------------------------------------------------------------------------------------- |
| `ArrayFieldRenderer`     | [`array-field-renderer.client.tsx`](../../src/form/renderers/array/array-field-renderer.client.tsx)       |
| `ArrayFormItemSection`   | [`array-form-item-section.client.tsx`](../../src/form/renderers/array/array-form-item-section.client.tsx) |
| `ConditionalArrayField`  | [`conditional-array-field.client.tsx`](../../src/form/renderers/array/conditional-array-field.client.tsx) |
| `ColumnsFieldSection`    | [`form-columns-section.client.tsx`](../../src/form/containers/form-columns-section.client.tsx)            |
| `SlotFieldRenderer`      | [`slot-field-renderer.client.tsx`](../../src/form/renderers/fields/slot-field-renderer.client.tsx)        |
| `DisplayFormItemSection` | [`display-field-renderer.client.tsx`](../../src/form/renderers/fields/display-field-renderer.client.tsx)  |
| `FieldRenderer`          | [`field-renderer.client.tsx`](../../src/form/renderers/field-renderer.client.tsx)                         |

Convention: `NewComponent` → `new-component.client.tsx`. Supporting hooks, variants, and
presentational sub-parts live alongside the entry file in the same folder; they are not
re-exported from the entry unless they are part of the component's public surface.

`form-item-node.client.tsx` dispatches `kind` values to the matching entry wrapper; the
wrapper resolves section context and RHF name prefixes, then renders the entry renderer.

## Groups

Semantic `<fieldset>` + `<legend>`. Legend **name**, **description**, and **action** placement is
defined in [fieldset legend contract](./fieldset-legend-contract.md) — renderer-owned, not
per-consumer markup.

Named groups and arrays use `heading: { label, hint?, labelVisibility?, accessory?, action? }` only — no top-level `legend`, `description`, or array `label`/`hint`.

`heading.accessory` is **group-only**: non-interactive status beside the legend label (badges,
static text). Do not pass buttons, links, or other focusable controls — collapsible groups
use the legend row for disclosure, and nested interactives corrupt fieldset naming.

`heading.action` is **group-only**: trailing compact inline controls on the legend row end
(same alignment as array `addAction.layout: 'inline'`). Prefer `sm` text/outline buttons.

Row, array, and slot headings ignore `accessory` and `action`.
Nested named groups derive subsection typography from nesting depth — no `legendSize`
override. `headingScale: 'field'` is the only authored type opt-in: it replaces that
structural legend and hint type with the field label and hint scale for the group's
density (comfortable label `md`, compact label `sm`; hint matches `Field.Hint`).
Spacing, disclosure, and legend semantics stay unchanged. There is no separate legend or
hint size. **External sibling spacing** is owned by the parent rhythm stack
(`FormRhythmStack`, group body `fieldStackRhythmVariants`, or an explicit layout wrapper) —
not by unconditional trailing margin on fieldset primitives. Nested groups and arrays follow
the same rule.

`FormItems` must render inside a rhythm owner: `<Form>` (wraps `FormRhythmStack`),
**`FormFieldStack`**, an explicit `FormRhythmStack`, or a parent that already applies
`fieldStackRhythmVariants` between siblings. Use `FormFieldStack` in modals where the caller
owns `FormProvider` + `useForm` and actions live in `Modal.Footer` instead of a `<form>` submit.

`FormSectionProvider` with `inRhythmStack` marks that a parent stack owns sibling gap; it does
not apply gap by itself. Header-embedded sections whose parent shell already spaces siblings
use that pattern instead of `FormFieldStack`.

```ts
{
  kind: 'group',
  heading: { label: 'Weapon' },
  fields: [
    { /* … */ },
    { kind: 'group', heading: { label: 'Damage' }, fields: [/* … */] },
  ],
}
```

`FieldGroup` (standalone) accepts `legend`, optional `hint`, `headingScale`, optional `density`
(`FormDensity` — rhythm and presentation size resolve together), `chrome`, and `disclosure`.
Schema-driven groups read the nearest `FormSectionProvider`; standalone `size` / `rhythm` props
are not allowed. See [forms hub — Form density](../forms.md#form-density).
Groups may declare `visibility` — hidden groups unmount and clear nested values.

**`GroupConfig.name` and RHF paths:** `name` on a group (required for optional-disclosure object
groups) is the owned object path for disclosure, watch, and clear — not an automatic `namePrefix`
for nested fields. `GroupFieldSection` passes the incoming `namePrefix` through unchanged; only
array and similar wrappers extend it. Author **fully qualified** leaf `name`s at the form root, or
short relative names only inside a scope that already sets `namePrefix` (for example array item
fields). Optional-disclosure tests use fully qualified leaves such as `savingThrow.failure` under a
`name: 'savingThrow'` group.

`density` on `GroupConfig` overrides inherited section density for the group subtree.

### Group `chrome`

Optional visual treatment for the legend + field stack. Variants are **mutually
exclusive** — omit for plain fieldset behavior.

| `variant` | Use                                                                                                                                                                                                                                                                           |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `rail`    | Left rail on the **field stack** only — legend stays outside. Pseudo rail at `left-2` (8px); total content inset (`compact`: `pl-8`; `comfortable`: `pl-9`). `tone`: `neutral` (default), `primary`.                                                                          |
| `inset`   | **Deprecated alias** for `rail` — same shared inset spacing as `rail`. Prefer `variant: 'rail'` for new authoring.                                                                                                                                                            |
| `panel`   | Rounded border box around the **field stack** only. Default: `{ variant: 'panel' }` → subtle wash. `emphasis`: `subtle` (default), `default` (muted), `strong`. `elevation`: `flat` (default), `raised`. `tone`: semantic wash (`info`, `success`, `warning`, `destructive`). |
| `outline` | Border-only box around the **field stack** — no background wash. `emphasis` maps to border ladder (`faint`, `subtle`, `default`, `strong`). `tone`: semantic border. `borderAccent`: `primary` for brand perimeter.                                                           |
| `divider` | Section separator on the fieldset. `edge`: `top` (default) or `bottom`; adds `pt-7` / `pb-7` (28px) with `border-t` / `border-b`. `strength`: `default` (default) or `subtle` — border contrast, not a color tone.                                                            |
| `callout` | Alert-shaped surface on the **field stack** only. `tone`: `info` (default), `success`, `warning`, `destructive`, `neutral`, or `default`.                                                                                                                                     |
| `accent`  | Light emphasis — `edge: 'top'` (`border-t-2 pt-4`) or `edge: 'legendRail'` (legend rail). `tone`: `neutral` (default), `primary`, or status (`info`, `success`, `warning`, `destructive`).                                                                                    |

`chrome` composes with `disclosure` — e.g. `outline` surface on the field stack inside an
inline-disclosure group.

### Group `fieldChrome` vs `chrome`

Two knobs — do not stack redundant boxes:

| Knob                          | Owns                                                                         | Use for                                         |
| ----------------------------- | ---------------------------------------------------------------------------- | ----------------------------------------------- |
| `fieldChrome`                 | Shared **field container** around the whole group (legend + fields)          | Default boxed sections                          |
| `chrome` (`FieldGroupChrome`) | Semantic treatment on the **field stack** (rail, panel, outline, callout, …) | Legend stays outside; decorates dependents only |

Inline disclosure groups skip the outer `fieldChrome` wrap while collapsed; the **expanded**
panel uses the resolved `fieldChrome` via `FieldChromeShell` (same path as non-disclosure
groups). `chrome` body classes still win when both are set.

### Group `disclosure`

Optional open/collapse and summary behavior. Composes with `chrome`.

| `variant` | Use                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `legend`  | Legend becomes a disclosure trigger; fields stay registered when collapsed. `defaultOpen` (default `true` for legend variant) is the initial open state when `persistOpen` is `false`, or the fallback when nothing is stored. `persistOpen` (default `true`) restores open state from `uiStateKey` + `collapseKey` in `localStorage`. Optional `collapseKey` overrides the persistence id (defaults to group `id` or legend slug). |
| `inline`  | Compact collapsed summary (faux input) that expands in place. `resolveSummary`, optional `summaryDependsOn`, `showDirtySuffix`, `panelDivider` (default `true`), `openLabel` / `closeLabel`. **Done** is an outline button in the expanded panel footer. Requires `FormProvider`.                                                                                                                                                   |
| `dialog`  | Same collapsed faux-input summary; the editor opens in a modal. **Done** (`closeLabel`) is the single footer action — edits apply live, so it only dismisses. `info` renders an inline label tooltip. `dialogHeadline` defaults to the group legend. Requires `FormProvider`.                                                                                                                                                       |

`resolveSummary` returns a `FieldGroupSummary`:

| Field       | Use                                                                                                                                                                                                                         |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `primary`   | Plain-text fallback when `status` is omitted — existing `primary` + `secondary` layout                                                                                                                                      |
| `secondary` | Muted explanatory line below the status row                                                                                                                                                                                 |
| `status`    | Structured status row — `label`, optional `tone` (`neutral` \| `success` \| `warning`), optional `indicator` (`dot` \| `inactive`). `dot` renders via `StatusDot` + `label` in one metadata item; `tone` maps to dot color. |
| `detail`    | Supporting detail on the status line (e.g. player access mode) — muted, middle-dot separated from the status segment                                                                                                        |
| `chrome`    | Collapsed container treatment — e.g. `{ variant: 'accent', tone: 'warning', emphasis: 'faint' }` (`data-summary-chrome`); expanded state ignores `chrome`                                                                   |

```ts
{
  kind: 'group',
  heading: { label: 'Campaign availability' },
  disclosure: {
    variant: 'inline',
    defaultOpen: false,
    summaryDependsOn: ['available', 'visibilityMode'],
    showDirtySuffix: true,
    resolveSummary: (values) =>
      values.available
        ? {
            status: { label: 'Available', tone: 'success', indicator: 'dot' },
            detail: 'All players',
          }
        : {
            status: { label: 'Unavailable', tone: 'warning', indicator: 'inactive' },
            detail: 'DM only',
            secondary: 'Hidden from discovery and selection in this campaign.',
            chrome: { variant: 'accent', tone: 'warning', emphasis: 'faint' },
          },
  },
  fields: [/* settings rows */],
}
```

Legend→body spacing for `FieldGroup` is owned by `StandardFieldGroupBody`: section/subsection tiers use
`resolveFieldGroupBodyRelationshipClassName` (`--form-heading-gap`, density-only) on a body-side wrapper when a body is visible;
`headingScale="field"` keeps `fieldAnatomyStackVariants` on the fieldset (`--field-region-gap`) with legend and description inside the heading cluster.
Array fieldsets gate the same stack with `showSectionHeader` (visible label band or chrome — not sr-only-only labels). `FieldGroupLegend`
keeps title, hint, and accessory anatomy only. In-flow array legends use
`fieldSetInFlowLegendClasses` and require a parent fieldset stack — never legend `mb-*`. `<legend>` is `w-full` and sits **outside** panel, outline, inset, and
callout **group chrome** boxes. The default
field container wraps the whole fieldset, including the legend and hint — see
[Field container chrome](#field-container-chrome-default). Divider and accent-top chrome
apply to the `<fieldset>`. Section chrome classes live in `field-group-chrome.css`; props map in `field-group-chrome.variants.ts`.

## Rows

Side-by-side leaf fields and slots in a shared **anatomy-grid** row (CSS subgrid with three
tracks: label / control / message). Row-level `visibility`, `separator`, and `className`. A
top-level row is **one** field container — unlike `columns`, siblings share the box. Slots
accept the same `width` tokens as leaf fields (`full`, fractions, `auto`, …).

Participating field types emit `Field.Root` three-region anatomy (`select`, `text`, `chips`,
`inlineSentence`, inline toggles, …). Fieldset-path renderers (`chips` outside rows) switch to
anatomy participation inside rows so mixed siblings align on shared tracks — e.g. stacked
`select` beside single-select `chips`. Hints in rows normalize to `below-control` (message
track). `RowConfig.align` applies only to legacy flex `FieldRow` (`layout="flow"`), not
anatomy-grid schema rows.

Layout detail: [sizing-and-spacing.md](./sizing-and-spacing.md). Regression stories:
`Internal/Forms/Layout/AnatomyRowToggleMatrix` (select + checkbox, select + chips).

### Row field dividers

`fieldDivider: { variant: 'pipe', tone? }` on `RowConfig` inserts a vertical pipe between row
siblings inside a shared row container. Divider spacing replaces `gap-x-*`:

| Rhythm      | Gutter each side of pipe |
| ----------- | ------------------------ |
| comfortable | `mx-8` (32px)            |
| compact     | `mx-6` (24px)            |

`tone` follows the border ladder (`faint` | `subtle` | `default` | `strong`; default `subtle`).
Dividers hide when the anatomy row collapses to a single column. Distinct from horizontal
`separator` (trailing `border-b` between stack siblings).

```ts
{
  kind: 'row',
  fieldDivider: { variant: 'pipe' },
  fields: [
    { type: 'select', name: 'school', width: '1/2', /* … */ },
    { type: 'chips', name: 'level', width: '1/2', /* … */ },
  ],
}
```

## Columns

Side-by-side **vertical stacks** of mixed form items (`kind: 'columns'`). Not a `row` — rows
are wrapping leaf siblings on one control band. Columns is layout-only: no fieldset, no
shared field container. Each child stays a top-level chrome unit.

Wide (viewport `md`): CSS grid of independent `FormRhythmStack`s. Optional `widths`:
`'equal'` (default, `md:grid-cols-2`) or `'primary-detail'`
(`md:grid-cols-[2fr_minmax(18rem,1fr)]`) — a primary column with a supporting control.
Ignored for three-or-more column layouts. Narrow default: the same stacks in
one column (all of column 1, then column 2). Optional `collapseOrder` reorders DOM
below `md` so tab order matches the single-column layout — do not use CSS `order`.

```ts
{
  kind: 'columns',
  // widths: 'equal' (default) | 'primary-detail'
  // collapseOrder: 'columns' (default) | 'interleave' | [[column, index], …]
  columns: [
    { fields: [/* description, primary abilities, hit die */] },
    { fields: [/* suggested ability scores */] },
  ],
}
```

| `collapseOrder`       | Collapsed reading order                                                      |
| --------------------- | ---------------------------------------------------------------------------- |
| `'columns'` (default) | Concatenate left to right — CSS-only                                         |
| `'interleave'`        | Zip `c1[0], c2[0], c1[1], c2[1], …` then leftovers — `matchMedia` below `md` |
| tuple list            | Explicit `[columnIndex, fieldIndex]` pairs; every field exactly once         |

Custom `collapseOrder` values other than `'columns'` use `matchMedia` below `md` — expect a
single-column first paint that remounts to the wide grid after hydration. Prefer `'columns'`
(default) when tab order matches left-to-right stacking.

Prefer `defineColumnsField()` for completion.

## Stacks

Layout-only — one slot in outer rhythm, no fieldset. Use `kind: 'dependent'` when a
controller field gates indented dependents:

> **Default dependent nest:** weaker flush-left rail + anatomy-derived horizontal alignment + host-aware fill. Opt out with `dependents.chrome: 'none'` for flush alignment (e.g. spell cantrip richtext). Detail: [sizing-and-spacing.md](./sizing-and-spacing.md) (`DEPENDENT_NEST_ALIGN_*`, `resolveDependentSectionStackClasses`).

| Concept            | Meaning                                                                                                                                                                                                                                                                                       |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Dependent nest** | Default when `dependents.chrome` is omitted or `'rail'` / legacy `'panel'` — `ui-field-dependent-nest` with alignment, rhythm (`--compact` / `--comfortable` inset), flush-left rail (`::before`), and host fill (`--host-field-container` / `--host-array-item`). No border or extra radius. |
| **Opt out**        | `dependents.chrome: 'none'` — no rail, fill, or nest inset.                                                                                                                                                                                                                                   |

- Field `[0]` (controller) — switch, select, etc. — always visible.
- Fields `[1..]` (dependents) render inside the nest when chrome is not `'none'`.
- **`dependents.chrome`**: `'none'` | `'rail'` | `'panel'` (legacy `'panel'` maps to the nest). Default `'rail'`.
- A top-level `kind: 'dependent'` stack gets one shared field container (`chrome?: FieldChrome` on `DependentConfig`). Nested dependents keep nest decoration but do **not** get additional field containers.
- Controller → dependents gap is **4px compact / 8px comfortable** (`resolveDependentSectionStackClasses`) on `data-field-dependent` only — not padding on the nest wrapper. Sibling fields inside the nest keep `fieldStackRhythmVariants`.
- Dependents hidden when the gate predicate is false — no empty nest.
- `dependentsVisibility` gates fields `[1..]`. When omitted and `[0]` is a switch, defaults to "switch is true".
- Dependents inherit parent `density` — no `density` knob on `DependentConfig`.
- Optional `confirmBeforeClear` on `DependentConfig` — when the controller is a **switch**, turning it off prompts before clearing populated dependent values. Absent by default.

Pair dependent scalars with `labelPosition: 'settings'`.

```ts
{
  kind: 'stack',
  layout: 'dependent',
  fields: [
    { type: 'switch', name: 'enabled', label: 'Primary ability minimum', hint: '…' },
    {
      type: 'number',
      name: 'score',
      label: 'Minimum ability score',
      labelPosition: 'settings',
    },
  ],
  // on `kind: 'dependent'` — same keys under `dependents`:
  // dependents: { chrome: 'none', fields: [...] }  // flush opt-out
}
```

Switch controller with confirm-before-clear (optional populated prose):

```ts
{
  kind: 'dependent',
  confirmBeforeClear: {
    headline: 'Remove cantrip upgrade?',
    description: 'This will remove the cantrip upgrade text you entered.',
    confirmLabel: 'Remove',
  },
  controller: {
    type: 'switch',
    name: 'hasCantripScaling',
    label: 'Cantrip Upgrade',
    labelPosition: 'settings',
    hint: 'Add rules for how this cantrip improves at higher character levels.',
  },
  dependents: {
    inset: false,
    chrome: 'none',
    fields: [
      {
        type: 'richtext',
        name: 'cantripScaling',
        label: 'Cantrip Upgrade',
        labelVisibility: 'srOnly',
      },
    ],
  },
}
```

Select controller with explicit gate (species class-policy pattern):

```ts
{
  kind: 'dependent',
  controller: {
    type: 'select',
    name: 'classPolicy.mode',
    label: 'Class restrictions',
    labelPosition: 'settings',
  },
  dependents: {
    visibility: visibleWhenClassPolicyNeedsIds(),
    chrome: 'panel',
    panel: { surface: { emphasis: 'subtle' } },
    fields: [
      {
        type: 'combobox',
        name: 'classPolicy.classIds',
        label: 'Classes',
      },
    ],
  },
}
```

Dependent stack with an array dependent — use `arrayItems` scope:

```ts
{
  kind: 'dependent',
  controller: { type: 'switch', name: 'enabled', label: 'Class-specific limits', hint: '…' },
  dependents: {
    chrome: 'panel',
    panel: { surface: { emphasis: 'subtle' } },
    scope: 'arrayItems',
    fields: [
      {
        kind: 'array',
        name: 'caps',
        addAction: { label: 'Add class limit' },
        fields: [/* … */],
      },
    ],
  },
}
```

## Field container chrome (default)

Every **top-level** `FormItem` in the schema `fields: []` gets one boxed field container —
solid background + border + 16px padding (`{ variant: 'container' }`) — regardless of
`kind` (`leaf`, `group`, `dependent`, `row`). `kind: 'slot'` opts out by default (custom
`render()` owns layout); pass `chrome: { variant: 'container' }` when a slot needs the
shared shell. `kind: 'columns'` is layout-only:
the wrapper has no field container; **each column child** is treated as a top-level unit.
**Nothing nested inside** a chromed unit (nested `fields`, dependent controller/dependents,
nested groups, nested dependents, rows, slots) receives field-container treatment. Top-level
`kind: 'array'` sections receive the same default field-container wrap as groups and leaves;
array **item rows** keep the existing item-shell model (subtle header + canvas body).
Nested arrays inside an array item or a chromed parent do not receive a second section wrap.

**Label and hint sit inside the box; validation errors sit outside.** Groups wrap the
borderless `<fieldset>` (legend, hint, and field stack) in `FieldChromeShell`,
matching chip, choose-count, and `EditableGrid` fields — UA legend overlay cannot sit on
the container border. Use `FieldsetChromeFrame` so `<legend>` stays a direct fieldset child.
Summary-disclosure groups still wrap only the expanded field stack so collapsed summary
chrome stays outside the box.

Resolution order:

1. Explicit `chrome` on the leaf, row, slot, or dependent — or `fieldChrome` on a group
   (`{ variant: 'none' }` opts out)
2. Section suppression (anything nested under a chromed group/array/dependent shell; array
   item shells; dependent panel/rail wrappers) — no cascade or default container
3. Nearest ancestor `fieldChrome` cascade on a group, array, or dependent region
4. Global default `{ variant: 'container' }` (top-level units only)

| Authoring knob                                                                            | Applies to                                      |
| ----------------------------------------------------------------------------------------- | ----------------------------------------------- |
| `chrome?: FieldChrome` on leaf fields, `kind: 'row'`, `kind: 'slot'`, `kind: 'dependent'` | That top-level node’s shared container          |
| `fieldChrome?: FieldChrome` on `group`                                                    | That group’s shared field container (+ cascade) |
| `fieldChrome?: FieldChrome` on `array` / `dependents`                                     | Cascade / opt-out for nested resolution         |

Group `chrome` (fieldset treatment: divider, callout, accent, …) remains separate from the
field container. Prefer semantic group chrome only (warning accents, callouts); neutral
outline/panel/rail group chrome is redundant with the shared field container.

## Field separators

`separator` on a leaf, row, or slot → trailing `border-b` before the next sibling.
Tones follow the shared border ladder: `subtle`, `default`, and `strong`. Field separators
default to `subtle`; the legacy `faint` field option has been removed. Padding follows inherited
stack rhythm: `pb-2` (8px) when `rhythm: 'compact'`, `pb-7` (28px) when `rhythm: 'comfortable'`.
On a `stack` → trailing divider after the whole stack (controller + dependents region).
Prefer stack-level `separator` for `layout: 'dependent'` blocks instead of putting it on the
controller field.
Token: `fieldSeparatorVariants`. Do not use row `className` for recurring dividers.

## Array fields

Repeatable section via `useFieldArray`. Item field names are **relative** (renderer prefixes
`arrayName.index`). Detailed collapsible items compose `CollapsibleListItem` — subtle header
(`bg-surface-subtle`) plus a **full-bleed** canvas body (`bg-background`). Compact inline rows
and `item.renderShell` entity cards are the other array-item layouts. Use `item.surface` /
`item.tone` or stack `dependents.surface` + `dependents.scope: 'arrayItems'` only when
overriding the default header.

**Authoring guide:** [array-field-authoring.md](./array-field-authoring.md) — headers, chrome
decision table, add menus, nested arrays, and common mistakes.

Array roots do not claim issues on their items. An item issue routes to the row's
control or slot. The array path itself still claims container issues such as
`too_small`.

**Implementation:** `form-item-node` dispatches `kind: 'array'` to
[`array-form-item-section.client.tsx`](../../src/form/renderers/array/array-form-item-section.client.tsx)
(or [`conditional-array-field.client.tsx`](../../src/form/renderers/array/conditional-array-field.client.tsx)
when `visibility` is set). Both render
[`array-field-renderer.client.tsx`](../../src/form/renderers/array/array-field-renderer.client.tsx)
— the array entry component. Per-row chrome lives in
[`array-field-item-content.client.tsx`](../../src/form/renderers/array/item/content/array-field-item-content.client.tsx).
See [Component entry files](#component-entry-files).

```ts
{
  kind: 'array',
  name: 'traits',
  heading: { label: 'Traits' },
  fields: [
    { type: 'text', name: 'name', label: 'Trait name', required: true },
    { type: 'textarea', name: 'description', label: 'Description' },
  ],
  addAction: { label: 'Add trait' },
  min: 0,
  max: 10,
  addActionVariant: 'outline',
  itemHeader: {
    fallback: (i) => `Trait ${i + 1}`,
    primaryField: 'name',
  },
  // density: 'comfortable', itemVariant: 'detailed', itemCollapsible: true,
}
```

**Heading:** Omit `heading` for layout-only arrays (e.g. dependents inside a labeled stack). Named headings render through `FormSectionHeader` in the fieldset `<legend>`; omitting `heading` avoids phantom legend spacing.

**Section rhythm:** `FieldGroup` and array fieldsets do not apply trailing sibling margin.
Parent `FormRhythmStack` or `fieldStackRhythmVariants` controls spacing between top-level
config items. Use `separator` or group `chrome: { variant: 'divider' }` when a stronger
structural break is needed between named sections.

**Item chrome:** Detailed rows compose `CollapsibleListItem` (header, summary, body, actions).
Compact inline rows use `ArrayItemShell` with `layout="compactRow"`. `itemVariant: 'auto'`
picks `compact` when item fields are a single leaf `row`; otherwise `detailed`.
`itemCollapsible: true` implies `detailed` unless `itemVariant: 'compact'` is explicit —
including nested arrays. Pass `itemVariant: 'detailed'` only when auto-resolution would
pick compact but disclosure chrome is still required without `itemCollapsible`.

```ts
{
  kind: 'array',
  name: 'tiers',
  heading: { label: 'Wealth tiers' },
  itemVariant: 'detailed',
  itemCollapsible: true,
  reorder: false,
  itemHeader: {
    primaryField: 'label',
    fallback: (i) => `Wealth tier #${i + 1}`,
    summary: (values) => formatTierSummary(values),
  },
  fields: [/* … */],
}
```

**Header scale:** Array section header rhythm/size follow `config.density ?? parent.density`;
item bodies still default to `compact` via `resolveSectionDensity`. Author with
`heading: { label, hint?, labelVisibility? }` only — not top-level `label` / `hint`.

### Collapse defaults and persistence

When `itemCollapsible: true` on detailed items:

- **One item** — expanded by default.
- **Two or more** — collapsed by default.
- **Manual toggles** — stored as per-item `open` / `closed` overrides and take precedence.

Pass `uiStateKey` on `<Form>` / `<TabbedForm>` (typically an entity or campaign id) to persist
overrides in `localStorage` keyed by `uiStateKey` + array path (`fullName`). Without
`uiStateKey`, overrides apply for the current mount only. Scope the key when one browser
session hosts multiple forms for the same campaign (e.g.
`${campaignId}:character-configuration`).

Use `itemCollapseKey` when rows expose a stable id field (default `'id'`). Rows without that
field fall back to `index:${index}` — suitable for fixed-order arrays such as wealth tiers.
Drag-reorder arrays should expose a stable id on each row.

### Zod

```ts
traits: z.array(z.object({ name: z.string().min(1), description: z.string() })),
```

### Defaults

`buildItemDefaultValues(config.fields)` seeds new items — exported from `@rpg/ui/form`.

Optional hooks:

| Property      | Purpose                                                                |
| ------------- | ---------------------------------------------------------------------- |
| `itemVariant` | `'auto'` \| `'compact'` \| `'detailed'` — row layout (default `auto`). |

**Compact inline rows** (`itemVariant: 'auto'` \| `'compact'` with a single leaf `row`) render field
participants on the shared `ArrayItemAnatomyGrid` shell — one label / control / message track grid
with subgrid field columns. Grip and actions span all three tracks and stay vertically centered in
the shared cell; label wrap and validation growth must not pin chrome to the label track or shift
it when the message track grows. Leaf `width` tokens (`full`, `auto`, fractions, `digits`, …)
compose the same way as schema `kind: 'row'` fields.

Regression fixtures: `Forms/ArrayField` → **Movement chrome stability** / **Examples unlabeled
inline row**; `Internal/Forms/Layout/AnatomyRowToggleMatrix` for stacked select + inline checkbox
rows.

| `item.surface` / `item.tone` | Item header — defaults to `{ emphasis: 'subtle' }`; override with raised elevation or semantic tone |
| `itemHeader` | Primary/fallback labels; optional `summary` on a second row below the title (detailed). |
| `itemHeader.showFallbackInHeader` | When true, appends ` · {fallback}` after the primary title (default `false`). |
| `itemCollapsible` | Detailed items only — collapse body into header row. |
| `itemCollapseKey` | Stable row field for persisted collapse overrides (default `'id'`; else `index:${index}`). |
| `reorder` | `'dragHandle'` (default) or `false` for fixed order. |
| `appendDefaults` | `(items) => defaults` replaces static defaults on append. |
| `addActionVariant` | Button visual style for the add control — mirrors `Button` `variant`; defaults to `outline`. |
| `addActionLayout` | `stacked` (default) — add control below items; `inline` — add control right-aligned in the legend row (`shrink-0`). |
| `showAddIcon` | When true (default), prefixes the add action with a `+` icon. Set `false` for non-add triggers (e.g. "Choose preset"). |
| `addActionSize` | Optional `Button` size override for the add control (`xs`, `sm`, `default`, `lg`); inherits from section rhythm when omitted. |
| `hideAddAction` | Omits the default add button (use an external slot instead). |
| `hideItemRemove` | Omits the default per-item remove button (not merely disabled). Use with `itemRemoveSlot`. |
| `itemRemoveSlot` | Custom remove control in the header actions rail; receives `ArrayFieldContext`. Pair with `hideItemRemove`. |
| `addActionMenu` | Searchable template dropdown for the add control; items carry `appendDefaults` and optional duplicate policy. |

```ts
{
  kind: 'array',
  name: 'grants',
  heading: { label: 'Grants' },
  addAction: { label: 'Add grant' },
  addActionMenu: {
    groups: [{ id: 'combat-traits', label: 'Combat & traits' }],
    items: [
      {
        id: 'movement-bonus',
        label: 'Movement bonus',
        description: 'Increase a movement mode speed.',
        groupId: 'combat-traits',
        searchTerms: ['speed'],
        appendDefaults: () => ({
          grantType: 'movement',
          movementMode: 'walk',
          movementOperation: 'bonus',
          movementValue: '5',
        }),
      },
    ],
  },
  fields: [/* item fields */],
}
```

When `addActionMenu` is set, `ArrayFieldRenderer` renders `ButtonDropdown` instead of a plain add
button. Searchable menus must include `searchNoun` on the menu config (`ButtonDropdown` uses the
same `noun` / `searchNoun` contract). Selecting an item appends `appendDefaults`, expands the new
row, and best-effort focuses the first eligible control inside it.
| `filterSelectDependsOn` | Root field names passed to `filterSelectOptions` as `watchedValues`. |
| `filterSelectOptions` | Cross-row select filtering inside array items. |
| `arrayPattern` | Domain hooks for array validation severity and focus navigation. |

### Composing custom array rows

When schema `kind: 'array'` layout is insufficient, feature code may compose rows from exported
primitives (`ArrayItemRowShell`, `ArrayItemInlineRow`, `ArrayItemLeadingChromeColumn`,
`ArrayItemActionsRail`, `useArrayItemRowState`) while keeping RHF `useFieldArray` and
`registerArrayFieldMutators`.

Custom rows must preserve navigation parity with schema-rendered arrays:

- Register the same leaf `FieldConfig` entries in resolver/`fields` trees so
  `collectArraySections` field order matches rendered controls (`effectId` before `amount`, etc.).
- Render controls with `FieldNode` + `buildFieldRendererIds` (`idPrefix`, `namePrefix`) — do not
  invent alternate DOM ids.
- Set `data-array-item-prefix` on the row shell to the item RHF prefix
  (e.g. `resolution.outcomes.0.applications.1`).
- Provide `ArrayFieldContext` when array-level `filterSelectOptions` applies.

### Field validation presentation (progressive)

Standard fields share one presentation policy via `resolvePresentedFieldError` /
`useFieldErrorPresentation`:

- Global RHF `mode` stays **`onSubmit`**. Issue production is unchanged; progressive UX is owned by
  the validation session (`FormUiProvider`) and the shared **field commit scheduler**
  (`useProgressiveFieldBinding`), not per-renderer `trigger` / touch copies.
- **Reveal eligibility** lives in `validationSessionRevealedPaths` beside submit/publish flags.
  A path shows chrome only when it is **revealed** (field commit), the session is **expanded**
  (failed Save/Publish or publish overlay), or `validationPresentation: 'always'`.
  **`resetValidationPresentation()`** clears the reveal set with those flags; successful save and
  discard already call it. Content shells may pass **`onResetValidationPresentation`** when publish
  flags are owned externally.
- **Commit phases** are declared once per registration: **blur** (text, textarea, rich text,
  number), **change** (select, switch, chips, radio, combobox, segmented control), and **composite**
  scopes for joined pair, input-select, inline sentence, and dice formula. After a path is revealed,
  later edits on that path revalidate on change; keystrokes before the first blur do not reveal.
  Reveal-set updates alone do not schedule validation — the user commit owns the first evaluation for
  that gesture. Remount refresh is a scheduler mount check (revealed key already committed, live path
  has no error); showing a dependent again after hide can restore chrome without a new commit. Tab
  switches do not reveal or revalidate inactive panels.
- **Error text**, **`aria-invalid`**, and **`aria-describedby`** come only from
  `useFieldErrorPresentation` / `resolvePresentedFieldValidation`. Production binders must not paint
  `fieldState.error` directly. Message regions mount only for presentable content (hint, non-empty
  error copy, or derived meta) — `invalid` alone must not mount an empty `ui-field__message` track.
  Row-owned copy (`errorPlacement: 'row'`, `suppressFieldErrorText`) keeps control `aria-invalid` and
  points `aria-describedby` at the row summary; inline field message tracks stay empty.
- Paths are **eligible** when config visibility / dependent gates allow presentation (inactive
  dependents are filtered from badges and issue lists). `clearErrors` on hide is hygiene only.
- **`valueSync`** patches use leaf `setValue` with `shouldValidate: false` / `shouldTouch: false`.

`validationPresentation: 'always'` remains the documented exception: every eligible issue is
revealed without a per-field commit. Progressive forms do not use it in production.

Inactive tabs still validate on Save; tab switching alone does not reveal untouched fields on other
panels.

**Heterogeneous rows:** set `item.resolveFields(row, index)` when each array item renders a
different `FormItem[]` (monster actions, traits). Registry, error maps, legend counts, and issue
routing expand one tree per stored row using current form values.

### Array validation presentation

Array item validation chrome is generic in `@rpg/ui/form` and is driven by RHF/Zod errors:

- Before the first failed submit, progressive presentation shows row issue chrome only for
  touched rows.
- After the first failed submit, all invalid rows in the form are flagged live.
- **Row-level** issues (`headerIssues` — index errors and cross-row issues) use a persistent
  `rowAlert` under the item heading, or at the top of the item when there is no heading.
  Row-level invalidation also applies a destructive border on the item shell. This is independent
  of `compact` vs `detailed` variant and of collapsible vs flat anatomy.
- **Field-level** issues stay on their controls when a matching eligible control is visible in an
  expanded row. When field copy is suppressed (`errorPlacement: 'row'`), no body field is rendered,
  the row is collapsed with a body, or an issue path has no inline control, joined field text uses
  `compactSummary` below any row alert — never duplicated on inline controls.
- Detailed collapsed rows still show an issue badge in the actions rail; row alerts remain visible
  outside the disclosure body. Expanded detailed rows omit the badge.
- Compact flat rows omit the badge and show the same row/field split as detailed flat rows.
  `flatNoHeader` items may still show a primary summary line from `item.header.primary` — that is
  not the same as item header chrome. Descendant errors still count toward the nearest detailed
  ancestor row.
- The array legend shows an invalid-row link after a failed submit. Clicking it jumps to the
  first invalid row in that array.

Submit failure expands the first invalid row and scrolls/focuses the best matching control when
one can be resolved. This expansion is session-only; it does not write a manual collapse override
to `localStorage`.

`validationPresentation` on `<Form>` / `<TabbedForm>` defaults to `'progressive'`. Use
`'always'` for demos or flows that should expose array row issue chrome as soon as errors exist.

`arrayPattern` can customize issue behavior:

```ts
{
  kind: 'array',
  name: 'tiers',
  heading: { label: 'Wealth tiers' },
  arrayPattern: {
    kind: 'levelRange',
    levelKeys: { min: 'minLevel', max: 'maxLevel' },
    getErrorFocusTarget: ({ issue, levelKeys }) =>
      issue.message.includes('cover levels') ? levelKeys?.max : levelKeys?.min,
  },
  fields: [/* … */],
}
```

### Conditional fields in items

`dependsOn` names are **item-relative**; `visibleWhen` uses relative keys (`v.type`).
Hidden item fields clear via `shouldUnregister` — mark them `z.optional()` in the item schema.

> Resolver `.omit` for hidden fields works on top-level keys only, not nested array items.

### Nesting

`ArrayConfig.fields` may contain nested arrays. Name scoping cascades (`root.0.sub.1.name`).
Avoid three+ levels for UX.

Nested `useFieldArray` under `shouldUnregister: true` is unsupported. `<Form>` uses that flag, so an array mount can drop sibling values that were only on `defaultValues`. `<TabbedForm>` keeps the default tree. Lists that share a structural object with sibling fields, including spell outcome effects, belong on `<TabbedForm>`. See [forms.md](../forms.md).

## Display fields

Read-only copy resolved from declared dependencies — no RHF registration, no custom `render()`.
Use `kind: 'display'` before a slot when the UI is static or `resolve.contentWhen` data.

```ts
{
  kind: 'display',
  id: 'tier-summary',
  resolve: {
    dependsOn: ['maxLevel'],
    contentWhen: (values) => ({
      variant: 'text',
      text: `Levels 1–${values.maxLevel}`,
      role: 'muted',
      live: 'polite',
    }),
  },
}
```

**Blocks (v1):** `text` (`supporting` | `caption` | `muted`, optional `live: 'polite'`), `notice`
(`AdvisoryAlert` props), `rulesPreview` (metadata, prose, guidance — not `html`),
`featureTableRow` (`title`, optional `metadata`, optional `typeLabel` — compact table icon card).
**`id`** is a
stable config identity among siblings (not an RHF path). **`resolve.dependsOn`** uses the same
relative paths as field `visibility`. Display items are excluded from `kind: 'row'` fields,
error ownership, and tab path prefixes. Empty resolved content renders `null` with no spacing
chrome.

## Slot fields

Semantic copy on headings, hints, summaries, and displays →
[semantic-copy.md](./semantic-copy.md).

### Before adding a slot

Use a slot only when none of these already express the behavior:

- `kind: 'display'` for read-only text, notices, or rules previews
- `visibility` for show and hide
- `optionsResolve` for options that depend on other values
- `hint.resolve` for dynamic hint copy
- `derivedMeta` for read-only metadata beside a field
- `valueSyncs` on `<Form>` or `<TabbedForm>` for writes that follow a driver field after mount
- `kind: 'dependent'` for a controller and its dependents
- `optionalDisclosure` for add, override, or clear-when-empty fields
- a `group`, `row`, `columns`, or standard field composition

If the same slot pattern appears twice, extend `@rpg/ui/form` instead of copying the slot.
A confirm-gated multi-path write is the exception: keep the planner, pending state, and
patch in a feature controller and present it with `ConfirmDialog`. A second confirmation
flow is not a reason to add a Form patch API. See the dashboard
[slot register](../../../../apps/dashboard/docs/form-slot-register.md).
A new production `kind: 'slot'` literal must be recorded in
[form-slot-register.md](../../../../apps/dashboard/docs/form-slot-register.md). The dashboard
ratchet rejects a new or renamed slot identity until that allowlist is updated on purpose.
Removing a slot does not require an allowlist edit.

Custom UI inside `FormProvider`. `name` aligns with a form value; defaults from form
`defaultValues`.

```ts
{
  kind: 'slot',
  name: 'prerequisiteEditor',
  render: () => <RequirementEditor name="prerequisiteEditor" />,
}
```

Slots inherit parent section `density` via `FormSectionContext` (written by
`SlotFormItemSection`). Slot components consume presentation through the section hooks — not
`resolveFormDensity`:

- **`useFormSectionRhythm()`** — stack gaps (`FormRhythmStack`, manual stacks that need rhythm)
- **`useFieldPresentationSize()`** — label, hint, and header chrome scale
- **`useFieldControlProps().controlSize`** (or the nearest `Field.Root`) — schema-owned control
  geometry

Do not call `resolveFormDensity` from slot `render()` bodies; production allowlist guards
reject unauthorized map usage. Inside a `kind: 'row'`, set `width` on the slot the same way as a
leaf field so it participates in the flex split.

Slots do **not** inherit the default leaf field container — including headless side-effect
slots (`render: () => null` or components that return `null`). Opt in with
`chrome: { variant: 'container' }` when the slot body should use the shared bordered shell.

Optional `label` + `hint` wrap content in `FieldGroup`. `separator` adds a trailing
divider after the slot (same as leaf fields and rows).
