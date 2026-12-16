# Fieldset legend name · description · action contract

**Authoritative** semantics for every production `<fieldset>` that exposes a group name.
Typography and density follow [heading hierarchy](./heading-hierarchy.md); container
authoring uses `heading: { label, hint?, … }` in [containers](./containers.md).

## Roles

| Role                       | DOM ownership                                                                                                                                  | Wired by                                                                                                                                                                             |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Accessible name**        | Native `<legend>` naming content only — label text, required marker, and **non-interactive** accessories that intentionally belong in the name | `FieldsetLegendHeaderComposition`, `FieldLegendLabel` + `composeFieldsetLegendNamingCluster`, or a plain sr-only legend string                                                       |
| **Accessible description** | Hint **outside** the `<legend>`; unique `hintId` on the hint node; fieldset `aria-describedby` → that id                                       | `hint` + `hintId` on `FieldsetLegendHeaderComposition`; `hint` + `hintId` on `FieldsetChromeAnatomy` / leaf field builders                                                           |
| **Interactive chrome**     | Fieldset **siblings** — inline add, legend actions, disclosure controls, info tooltips                                                         | `action`, `legendLabelChrome`, collapsible disclosure row; `FieldLegendActionSibling`, `FieldLegendLabelChromeSibling`, `FieldLegendInfoSibling`                                     |
| **Presentation**           | Shared layout (alignment, density, rhythm) — not consumer CSS                                                                                  | **`FormHeadingRow`** inside element shells (`FormSectionHeader`, `FieldsetLegendHeaderComposition`, presence headers); `FormSectionLegendNamingHeader` for naming-only legend stacks |

## API guards (types / owners)

- **`FormSectionLegendNamingHeader`** — `hint` and `action` are **`never`**. Use inside a naming `<legend>` or disclosure trigger label stack only.
- **`FormSectionHeader`** — standalone section chrome with optional hint and trailing action. **Do not** mount it inside `<legend>`.
- **`FieldsetLegendHeaderComposition`** — splits `FieldsetLegendNamingProps` (legend slot) from `FieldsetLegendChromeProps` (fieldset siblings). Prefer this for arrays, `FieldGroup`, and `CompositeGroup`.
- **`FieldsetChromeAnatomy`** — leaf fieldsets: `legend` must be a `FieldsetLegendNamingElement`; below-label hints route through anatomy `hint` / `hintId`, not legend children.
- **`FieldLegendLabel`** — name cluster only; pass `info` through `FieldLegendInfoSibling` on the fieldset.

## `id` dual use

- **`labelId` / legend label `id`** — heading identity (`aria-labelledby` on unrelated regions).
- **`hintId`** — description identity (`aria-describedby` on the fieldset or control). When relocating hints, merge description ids; do not drop error or other description references.

## Heading row (D1)

Field-scale and structural fieldset headings use the **split legend** (sr-only naming `<legend>` + visible `ui-field-group__heading` box) composed with **`FormHeadingRow`** for name cluster, actions, and hint. The fieldset is **not** a CSS grid for legend actions; actions are fieldset siblings. Name→hint gap is **2px** (field) or **4/8px** (structural) on the heading row, not the region gap between heading and body. See [heading hierarchy](./heading-hierarchy.md#heading-row-formheadingrow) and [consumer dispositions](./form-anatomy-consumers.md).

## Consumers (audit reference)

| Surface                                             | Owner                                                    | Contract                    |
| --------------------------------------------------- | -------------------------------------------------------- | --------------------------- |
| `FieldGroup` (static / collapsible)                 | `FieldsetLegendHeaderComposition` via `FieldGroupLegend` | Compliant                   |
| Array section header                                | `FieldsetLegendHeaderComposition`                        | Compliant                   |
| `CompositeGroup` fieldset path                      | `FieldsetLegendHeaderComposition`                        | Compliant                   |
| Leaf fields (`TextField`, grids, …)                 | `FieldsetChromeAnatomy` + `FieldLegendLabel`             | Compliant                   |
| Modal inner fieldset (`FieldGroupDialogDisclosure`) | sr-only text-only `<legend>`                             | Compliant (name only)       |
| Dashboard / modals without fieldset                 | `FormSectionHeader`                                      | N/A — not a legend composer |

## Related

- [heading hierarchy](./heading-hierarchy.md) — tier, `headingScale`, label visibility
- [containers](./containers.md) — `heading.accessory`, `heading.action`, group chrome
- [form-anatomy-consumers.md](./form-anatomy-consumers.md) — production dispositions
- Source: [`fieldset-legend-header-composition.client.tsx`](../../src/form/presentation/fieldset-legend-header-composition.client.tsx), [`fieldset-chrome-anatomy.tsx`](../../src/components/field/groups/fieldset-chrome-anatomy.tsx)
