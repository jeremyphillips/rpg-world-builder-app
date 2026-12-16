# Form semantic copy

Where each kind of user-facing string belongs in schema-driven forms. This page is the
**authoring contract** for copy placement — not the slot decision tree, heading tier rules, or
display-field variant catalog.

- Slot vs config tradeoffs → [.cursor/rules/form-slots.mdc](../../../../.cursor/rules/form-slots.mdc)
- Heading tiers, `labelVisibility`, and row anatomy → [heading-hierarchy.md](./heading-hierarchy.md)
- `kind: 'display'` blocks and container shapes → [containers.md](./containers.md#display-fields)
- Dashboard field modules and validation catalogs → [form-lib-conventions.md](../../../../apps/dashboard/docs/form-lib-conventions.md#field-copy-placeholders-hints-validation)

## Copy purposes

| Purpose                | Meaning                                                                             |
| ---------------------- | ----------------------------------------------------------------------------------- |
| **Field name**         | Accessible name for one control (`label`).                                          |
| **Heading**            | Section or composite title (`heading` on groups, arrays, and slot headings).        |
| **Hint**               | Author guidance tied to a field or heading cluster — static or `hint.resolve`.      |
| **Field validation**   | Tier-1 issue copy from registered field labels + `fieldValidationMessages`.         |
| **Derived metadata**   | Read-only facts computed from current values (`derivedMeta`).                       |
| **Composite summary**  | One line summarizing several bound values (array item header, optional disclosure). |
| **Preview**            | Read-only rules or remote asset preview — not editable value chrome.                |
| **Operation status**   | Save/publish/validation progress for the current action (local to the shell).       |
| **Local alert**        | Inline advisory or error scoped to one region (not a substitute for hints).         |
| **Independent notice** | Standalone read-only copy with no field name (`kind: 'display'`).                   |
| **Empty state**        | Zero-data affordance copy, including its primary action when the list is empty.     |

## Purpose → API

| Purpose            | Author with                                                                                                                                                                                                               |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Field name         | Leaf `label` (and `labelVisibility` when the visible title lives on a parent heading).                                                                                                                                    |
| Heading            | `heading: { label, … }` on `kind: 'group'`, `kind: 'array'`, or slot `heading` where applicable.                                                                                                                          |
| Hint               | Leaf `hint` / `hint.resolve`; group or array `heading.hint` (`FormHeading` — supports `resolve` on **groups**, not on slot headings).                                                                                     |
| Field validation   | Message-free Zod + resolver field map (`fieldValidationMessages`, field `label`) — [forms.md](../forms.md#default-error-messages).                                                                                        |
| Derived metadata   | `derivedMeta` on a leaf — [field-types.md](./field-types.md#derived-metadata-derivedmeta).                                                                                                                                |
| Composite summary  | `item.header.summary` on arrays; `optionalDisclosure.summary` on presence-backed fields — [array-field-authoring.md](./array-field-authoring.md), [optional-disclosure-ownership.md](./optional-disclosure-ownership.md). |
| Preview            | `kind: 'display'` (`rulesPreview`); optional-disclosure `sourcePreview`; stored-asset preview hooks on file fields — [containers.md](./containers.md#display-fields).                                                     |
| Operation status   | Feature-local status region (e.g. TabbedForm footer summary after submit) — [forms.md](../forms.md#tabbedform).                                                                                                           |
| Local alert        | Copy on the owning `ConfirmDialog`, modal body, `Alert`, or other region-scoped shell — not `kind: 'display'`.                                                                                                            |
| Independent notice | `kind: 'display'` (`text`, `notice`, `rulesPreview`, …).                                                                                                                                                                  |
| Empty state        | Array empty-state chrome (`emptyState`, `emptyStatePrimary`); optional-disclosure add labels and collapsed affordances.                                                                                                   |

### Slot headings and dynamic hints

- **`composition: 'control'`** — `heading.hint` is a **static** string or `{ text, position? }` only
  (`ControlSlotHeading`). The control-slot renderer does not run `hintWhen`.
- **`composition: 'group'`** — `heading.hint` is a **string** only (`GroupSlotHeading`). No hint
  objects or resolvers.
- **Named `kind: 'group'`** — `heading` remains `FormHeading`; `hint.resolve` and icon hints are
  allowed on the group legend, same as leaf fields.
- Types reject `resolve` (and hint icons) on control- and group-slot headings — do not add a
  parallel resolver in slot implementations.

## Examples (existing patterns)

**Leaf hint** — below-label guidance on a scalar field:

```ts
{
  type: 'text',
  name: 'name',
  label: 'Name',
  hint: { text: HERITAGE_NAME_HINT, position: 'below-control' },
}
```

(Source: `species-heritage-form-fields.ts`.)

**Group hint** — static copy on the section legend:

```ts
{
  kind: 'group',
  heading: { label: HERITAGE_GROUP_LEGEND, hint: HERITAGE_GROUP_DESCRIPTION },
  fields: [/* … */],
}
```

**Control-slot heading hint** — renderer-owned label cluster; static hint only:

```ts
{
  kind: 'slot',
  composition: 'control',
  name: '_identityNameField',
  heading: { label: 'Character name', hint: nameFieldHint },
  render: renderNameField,
}
```

**Group `hint.resolve`** — `FormHeading` on named `kind: 'group'` sections accepts the same
`FieldHintConfig` as leaf fields (not slot headings). Group legends resolve dynamic hints through
`resolveGroupSectionDescription`, which calls `resolveFieldHintPresentation`. **Production group
headings use static `heading.hint` strings** — for example `movementAlternativeGroupField` in
`content-movement-form-fields.ts` sets `hint: MOVEMENT_ALTERNATIVE_HINT` on the legend while the
nested modes chips field owns `hint.resolve`.

Types allow `hint.resolve` on a group legend even though no shipped group heading passes `resolve`
today:

```ts
{
  kind: 'group',
  heading: {
    label: 'Section title',
    hint: {
      resolve: {
        dependsOn: ['driverField'],
        hintWhen: (values) => /* … */,
      },
    },
  },
  fields: [/* … */],
}
```

Production dynamic hint on a leaf — weapon properties chips in `weapon-form-fields.ts`:

```ts
{
  type: 'chips',
  name: 'properties',
  label: vocabularyFieldLabel(WEAPON_PROPERTY_TERM, { plural: true }),
  hint: { resolve: weaponPropertyDynamicHint },
}
```

**Derived metadata** — informational rows under the control:

```ts
{
  type: 'inlineSentence',
  name: MONSTER_HIT_POINTS_DICE_FACES_FIELD,
  label: 'Hit dice',
  derivedMeta: hitPointsDicePreviewMeta(),
}
```

(Source: `monster-hit-points-form-fields.ts`.)

## When local copy is legitimate

Keep copy **inside** the widget or shell that owns the behavior — only when config cannot name a
single field or heading:

| Case                               | Legitimate because                                                                                                     |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| **Operation status**               | Tied to submit/publish timing for the whole form shell, not one control.                                               |
| **Empty state with action**        | Zero-row affordance includes the add/seed action label for that list or disclosure lane.                               |
| **Preview**                        | Read-only snapshot (rules HTML, asset thumb, OD `sourcePreview`) — not a second label.                                 |
| **Composite summary**              | Joins multiple bound paths for collapse chrome (`item.header.summary`, OD `summary`).                                  |
| **Local alert**                    | Confirm, modal, and recovery copy on the dialog or alert that owns the action — not `kind: 'display'`.                 |
| **Nested field with label + hint** | Child leaves inside a named group already carry their own `label` and `hint`; do not hoist them to the parent heading. |

## Anti-patterns

| Anti-pattern                                      | Instead                                                                                                                                                    |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Supporting line **inside** a control-slot widget  | `heading.hint` on `composition: 'control'` or a leaf `hint` on a bound field the slot owns.                                                                |
| Second **heading** that repeats the parent legend | One `heading` on the group/array/slot; children use `label` or `labelVisibility: 'srOnly'`.                                                                |
| Field **summary** rendered as a body sibling      | `derivedMeta`, array `item.header.summary`, or `kind: 'display'` — stay in the message/summary regions ([sizing-and-spacing.md](./sizing-and-spacing.md)). |
| Raw **label + input** in slot `render()`          | `composition: 'control'` with `heading` + `@rpg/ui` primitives, or a standard leaf field.                                                                  |

## Related enforcement

- PR lens for new slots and copy placement → [.cursor/skills/pr-review/SKILL.md](../../../../.cursor/skills/pr-review/SKILL.md) (lens 8).
- Settings-row helper copy → [sizing-and-spacing.md](./sizing-and-spacing.md#dense-settings-rows) (prefer `hint`, not trailing slots).
