# Forms in `@rpg/ui`

Styling policy for field chrome and controls: [AGENTS.md](../../../AGENTS.md#styling-conventions),
[ui-architecture.md](./ui-architecture.md), [semantic-control-css.md](./semantic-control-css.md).

The form system is two layers:

1. **Field primitives** (`@rpg/ui`) — compound `Field.*`, prop-based wrappers (`TextField`,
   `SelectField`, …), layout (`FieldGroup`, `FieldRow`). Visual + a11y only; **no**
   form-library coupling.
2. **Schema-driven renderer** (`@rpg/ui/form`) — `<Form>` is the **only**
   `react-hook-form`-aware surface. Pass a Zod schema + `fields` config; it wires
   `Controller`, validation, and conditionals.

```text
@rpg/ui      → Field.* , TextField … , FieldGroup , FieldRow , ChipsField     (RHF-agnostic)
@rpg/ui/form → <Form> , <TabbedForm> , <WizardStepForm> , FieldConfig         (RHF-aware)
```

Rule of thumb: start with `<Form>`. Drop a layer only when the config can't express what
you need — and consider whether the gap belongs in the renderer.

### Managed media slots

Managed `ContentMedia` values are not native file fields. Dashboard integrations
render `ManagedMediaField` through a form slot; it watches and updates the RHF value
while `MediaFieldSummary` in `@rpg/ui` remains controlled and API-free. Continue to
use `type: 'file'` only for browser `File`/`File[]` values such as account avatars.

## When to use which layer

| Use…                                | When…                                                                |
| ----------------------------------- | -------------------------------------------------------------------- |
| `<Form>`                            | Standard config-shaped form — default choice.                        |
| `<TabbedForm>`                      | Settings-style tabs; one Save validates all panels together.         |
| `<WizardStepForm>`                  | Schema-driven step inside `<Wizard>` with Back-restore.              |
| Field wrappers + your own `useForm` | Hand-placed control, bespoke submit, or layout config can't express. |
| Compound `Field.*`                  | One-off layout needing a11y wiring without the config shape.         |

## TabbedForm

All tab panels stay mounted so every field registers and Save validates the **merged** schema.
Section navigation is a [`SegmentedControl`](../src/components/choice/segmented-control.client.tsx)
in the same field-stack column as `FormItems` / FieldGroups.

**Accessibility model:** TabbedForm intentionally uses a **toggle-button group** (`role="group"`,
`aria-pressed`, `aria-controls`) — not the WAI-ARIA Tabs pattern. Section buttons activate on
click and on arrow keys; inactive panels stay mounted but use the `hidden` class. This matches
settings-style section switching rather than roving tablist focus.

After the first failed submit, invalid sections show **count badges** on their triggers, the form
**auto-switches** to the first invalid section and focuses its control, and a **footer summary**
(`role="status"`) lists affected tabs with **Review {tab}** actions. Badges and the summary
live-update as errors are fixed and disappear when validation passes. Inactive panels still
suppress inline error text until their tab is active.

Optional `TabbedFormTab.leadingIcon` (decorative Lucide node with `aria-hidden`). Optional
non-field UI: `TabbedFormTab.header`. Sticky chrome, sheets, and footers:
[patterns.md](./forms/patterns.md#tabbedform).

### `errorPaths` for header-only tabs

Tab ownership is inferred from each tab's `fields` tree. Header-only tabs that render
editors via `FormEmbeddedMasterDetailEditor` (or similar) with `fields: []` must
declare the RHF root paths they own via `errorPaths` — otherwise validation issues on
those paths are orphaned and never appear on tab badges or the footer summary.

`errorPaths` **supplements** inferred prefixes; it does not replace them. Use it only
when fields live outside the tab's `fields` array.

```ts
{
  id: 'heritage',
  label: 'Heritage',
  fields: [],
  errorPaths: ['heritage'],
  header: createElement(SpeciesHeritageTab, { formCtx: ctx }),
}
```

### Aside + compact Preview

Optional `aside` renders inside `FormProvider` (consumers use `useWatch` / `useFormContext`).
When present, the body is a full-width two-column grid from `xl`: form column `minmax(0, 1fr)` with
aside `280px` until `2xl`, then the same form track with aside `21rem`; gap `gap-6`. Page max-width
is owned by the dashboard `PageShell` — TabbedForm fills that column. The
sticky footer stays in the form column. Below `xl` the aside is
hidden. `tabRowTrailing` places a compact action on the sticky tab row (dashboard uses this
for **Preview**). `TabbedFormChromeContext` exposes `activeTabId`.

Classes: `ui-tabbed-form`, `ui-tabbed-form__body`, and `ui-tabbed-form__aside` on `TabbedForm`. PreviewRail
primitives live in `@rpg/ui` (`PreviewRail`).

Content catalog examples: `buildSpeciesTabs` and `buildClassTabs` in the dashboard
species/class `*-form-fields.ts` modules.

### `resolverFields` for validation message copy

The Zod resolver builds its field error map from `tab.fields` only. Header/master-detail
editors that render via `FormItems` + `namePrefix` must also supply matching
`resolverFields` on the tab — same `FormItem` shapes with **full** RHF paths
(`heritage.name`, `traits`, `characterCreation.levelLimits.classLevelCaps`, …).
These configs are **not rendered**; they exist solely so tier-1 validation copy uses
field labels instead of Zod defaults. A `kind: 'slot'` or array container labels
only its own path. A nested issue uses a registered descendant, or the unlabeled
catalog (`Required.` / `Add at least one item.`) when nothing is registered.

Pair `resolverFields` with `errorPaths` on header-only tabs: `errorPaths` drives tab
badges and the footer summary; `resolverFields` drives inline message copy.

Tab badges appear after **any** failed submit or publish attempt
(`hasAttemptedSubmit || hasAttemptedPublish`). Content forms with preview enabled
auto-own the hoisted `name` field on the first tab — do not hand-wire `errorPaths:
['name']` per feature.

Dashboard helpers: `prefixFormItems`, `embeddedArrayResolverField`, and
`embeddedMasterDetailTabValidation` in `tabbed-form-resolver-fields.ts` (dashboard).
Dev-only warnings fire when header-only tabs omit wiring; set
`skipHeaderOnlyValidationWiring` on non-form chrome tabs.

### Shell layout (`Form` and `TabbedForm`)

`Form` and `TabbedForm` share one layout policy via `resolveFormShellLayoutMode` in
`form-shell-layout.lib.ts` and `FormShellChildren`. Shells must not re-derive docked vs
document-sticky vs external vs plain with local booleans.

| Mode              | When                                                             | Scroll / footer                                                                                          |
| ----------------- | ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `external`        | `externalFooter`                                                 | Overlay-owned `DialogPanelScrollRegion`; footer model via `FormShellFooterScope` / `FormShellFooterSlot` |
| `document-sticky` | `stickyFooter` / `stickyChrome` + `documentScroll`, not external | Natural content height; `FormActionsBar` sticky during ancestor scroll                                   |
| `docked`          | sticky on, not document scroll, not external                     | Bounded `FormStickyScrollBody`; docked `FormActionsBar`                                                  |
| `plain`           | sticky off, not external                                         | Flat footer region (alert, summary, actions) without actions toolbar chrome                              |

Precedence: **external** wins over **document-sticky** and **docked** — `documentScroll` does not
create a bounded inner scroller when `externalFooter` is set.

Placement in every mode:

- **Header** sits in the scroll region, outside `contentWrapper` (wrapper wraps fields / tab panels only).
  When `contentWrapper` is set, the shell passes a `FormRhythmStack` of field peers into the
  wrapper so overlay chrome (`DrawerShell.Body`, etc.) cannot collapse `--form-stack-gap`.
- **`scrollBodyClassName`** (top inset) enters through the shared scroll slot (`FormStickyScrollBody`
  or external `DialogPanelScrollRegion`), not as padding on the scroll container alone.
- **Validation summary** and **form error** live with footer chrome — inline `FormActionsBar` / flat
  footer for non-external modes; `FormShellExternalFooterContent` + optional
  `FormShellValidationSummaryPortal` for overlays.
- **Aside** (`TabbedForm` only) stays beside the form column in docked, document-sticky, plain, and
  external modes.

Dashboard wiring: catalog `scrollMode: 'viewport'` (`ContentSchemaFormShell`) keeps
`documentScroll={false}` with `scrollBodyClassName="pt-8"` so preview and non-tab content forms stay
docked. Settings-style routes use `documentScroll` (campaign settings). Quick NPC overlay uses
`stickyChrome={false}` + `externalFooter`.

### Tab navigation setters (`TabbedForm`)

Two independent tab-change paths:

| Setter / API                                                                                   | Runs `onBeforeActiveTabChange`? | Use                                                                             |
| ---------------------------------------------------------------------------------------------- | ------------------------------- | ------------------------------------------------------------------------------- |
| User section control (`setActiveTabIdForUser`)                                                 | yes                             | Block leaving a tab while inline editing (Quick NPC editing lock)               |
| Validation-directed navigation (`setActiveTabIdForValidation`, invalid submit, summary Review) | no                              | Jump to the first invalid tab after Save without treating it as user navigation |

`defaultActiveTabId` is initialization-only. URL- or parent-driven selection uses the controlled pair
`activeTabId` + `onActiveTabChange`. When `tabs` no longer contain the active id, the shell selects the
first remaining tab.

### Silent validity (`validateSilently`)

`<Form>` and `<TabbedForm>` expose `validateSilently(values)` on `FormUiContext`. It runs
the **same** `makeResolver` instance used at submit (including hidden-field omission and tab
`resolverFields`) without calling `form.trigger()` or populating RHF `errors`.

Use `useSilentFormValidity()` for optional **secondary UI** (e.g. "Ready to create" status) —
not as the Create submit gate. Edit-mode footers and leave guards use **session baseline
divergence** (`useFormBodyUnsaved` / `areFormValuesEqual`), not React Hook Form `dirtyFields` or
`isDirty`. Tabbed forms: resolver items include `collectTabbedFormResolverItems(tabs)` — not the
visible `fields` tree used for issue grouping.

### Unsaved state, baseline lifecycle, and leave guards

**Ownership.** The form session holds one baseline document and one canonical equality function
(`areFormValuesEqual` in `form-values-equal.lib.ts`). Body unsaved means the participating
current document is not equal to that baseline. RHF `dirtyFields` / `isDirty` are mutation logs — they are
not read for unsaved footer enablement, route blocking, or `beforeunload`. A reset establishes
its baseline synchronously from the reset document so later edits continue to compare against
the acknowledged values.

**Equality rules** (single function, all consumers):

- A missing key and `undefined` are equal.
- `false`, `''`, `0`, `null`, and `[]` are real values — not collapsed into `undefined`.
- Array order and length matter; reorder is a change.
- Extra keys on either side count.
- No reads or writes of private RHF `_defaultValues` / `_formValues`.

**Participating values** (submit-shaped compare):

- Visible and inactive-tab values participate; switching tabs is not a reset.
- Hidden fields (`visibility` / resolver omission) are stripped from both sides via the hidden-path
  set before compare.
- Display slots and non-registered chrome do not participate.
- Nested editors with their own form (campaign access, subclass detail) report their own boolean
  unsaved flag; parent composition ORs those signals and does not re-derive them from the parent
  dirty map.

**Baseline lifecycle.**

- Mount: `useMountCapturedSchemaFormDefaults` merges synthesized field defaults with the caller
  snapshot; caller `undefined` preserves synthesized defaults for omitted paths.
- Routine baseline writer: `form.reset(next)` after save, discard, or successful persist.
  `registerFormSessionBaseline` wraps `reset` so the session baseline advances with each reset that
  does not pass `keepDefaultValues: true`.
- Late registration: `useLateBaselineRegistration` / `establishLateBaseline` may call public
  `resetField(path, { defaultValue })` once per path per baseline generation when the path is
  eligible (missing/`undefined` on baseline, not touched, live value `undefined` or already equals
  the authored default). Repeatable array controls register their empty default on existing
  parents only. Registering a nested array must never insert a new row into the baseline.
- With unregistering forms, an absent object with only descendant dirty flags inherits its defaults.
  An explicitly cleared field still participates. Read unsaved state inside the form providers and
  pass the resulting boolean to external UI so it sees the same document and nested edit flags.

**Mutation classes.**

| Class             | Examples                                                                           | May diverge from baseline? |
| ----------------- | ---------------------------------------------------------------------------------- | -------------------------- |
| Initialization    | `defaultValues`, `reset` to a new baseline                                         | No                         |
| Structural repair | Master-detail deep-fill once after hydration (missing/`undefined` keys only)       | No after repair            |
| Derived sync      | `FormValueSyncEffects` — idempotent, driver-gated, canonical equality before write | Only when driver changed   |
| User-authored     | Control `onChange`, `setValue` user writes, master-detail add/remove/reorder       | Yes                        |

**Leave lifecycle** (dashboard: `useUnsavedChangesConfirm` + `FormUnsavedChangesRouterAdapter`).
Phases: `idle`, `blocked`, `confirming`, `discarding`, `cancelling`, `trusted`, `settled`. Dirty
navigation opens the confirm dialog once. **Keep editing** / Escape cancels and `blocker.reset()`.
**Discard** arms a single-use bypass for that attempt, then `blocker.proceed()`; dialog close while
`discarding` or `trusted` does not reset navigation. **Save and leave** uses `runTrusted` with a
fresh attempt id. `beforeunload` listens to the same composed dirty signal as the router guard — no
second authority.

### Text field trailing actions (`trailingAction`)

Use `trailingAction` on `type: 'text'` when an operation directly populates or acts on that
field value (e.g. Name → Generate). The renderer composes `InputActionGroup` and always sets
`type="button"` on the attached action so it never submits the parent form.

| Error kind                                    | Owner                                              |
| --------------------------------------------- | -------------------------------------------------- |
| Field validation (empty name, invalid format) | `Field.Error` / RHF — input `aria-describedby`     |
| Attached operation failure (API/generation)   | `trailingAction.error` — action `aria-describedby` |

Do not route operation failures through Zod/RHF just to display them. Use separate form-level
actions (Save, Create, Reset) when the operation affects the workflow broadly, not a single
field value.

### SearchBar (discovery / catalog search)

Use [`SearchBar`](../src/components/field/search-bar/search-bar.client.tsx) for magnifier + optional clear —
not a hand-wired `Input` + icon. **`ariaLabel` is required** (semantic name); `placeholder` is
presentation-only. `appearance="field"` is the bordered control; `appearance="embedded"` is for
popover toolbars — use [`ComboboxSearchField`](../src/components/field/combobox-field/combobox-field-parts.client.tsx)
(`InteractiveListToolbar` + embedded `SearchBar`) so horizontal inset is owned once by
`.ui-interactive-list__toolbar-search`; embedded `SearchBar` owns icon/input gap and row min-height.

Clear uses [`FieldClearAffordanceButton`](../src/components/field/anatomy/field-clear-affordance.client.tsx)
(`variant="inset"`) with focus restored to the input after clear. Control scale resolves via
explicit `size`, then `FilterChromeProvider`, then `FormSectionProvider` —
see [`useSearchBarControlSize`](../src/components/field/search-bar/use-search-bar-control-size.client.ts).
Stories: `@rpg/ui` Storybook → Forms/SearchBar.

Filter schemas opt in with `control: 'search'` on `createTextFilter` (default remains plain
`Input`). Floating text filters cannot use `control: 'search'`.

## Vertical rhythm (three tokens)

One owner per vertical relationship — do not stack `gap-*`, `space-y-*`, or sibling
margins on field wrappers to substitute for these tokens. Detail:
[sizing-and-spacing.md](./forms/sizing-and-spacing.md).

| CSS variable         | Follows                                                | Owner                                          | Use                                                                                   |
| -------------------- | ------------------------------------------------------ | ---------------------------------------------- | ------------------------------------------------------------------------------------- |
| `--field-region-gap` | Presentation size (`xs`/`sm` → 4px, `md`/`lg` → 6px)   | `ui-field` column anatomy                      | Label → summary → control → message inside one field; field-scale group legend → body |
| `--form-stack-gap`   | `FormDensity` (`compact` → 16px, `comfortable` → 24px) | `FormRhythmStack` / `fieldStackRhythmVariants` | Peer siblings: fields, groups, arrays, mixed stacks                                   |
| `--form-heading-gap` | Density (12px compact / 16px comfortable)              | Structural group body wrapper                  | Visible heading cluster bottom → first field in a section or subsection group         |

`FormRhythmStack` reads density from `FormSectionProvider`; its optional `className` is
**layout chrome only** (`min-w-0`, grid tracks) — not peer gap overrides. `<Form>` and
`<TabbedForm>` both default to `DEFAULT_FORM_DENSITY` (`comfortable`) when `density` is omitted.

### Headings

Field labels, field-scale legends, and structural legends share one heading cluster
(`FormFieldLabel`, `FormSectionHeader`, `FormHeadingRow`). Fieldset groups use the split legend:
sr-only naming `<legend>` plus a visible heading box for name, actions, and hint.
Legend→description spacing stays inside the cluster; cluster→body uses `--form-heading-gap` for
structural groups and `--field-region-gap` for field-scale groups. See
[heading-hierarchy.md](./forms/heading-hierarchy.md). Copy placement per purpose (hint vs summary vs
display) → [semantic-copy.md](./forms/semantic-copy.md).

## Slot compositions (`kind: 'slot'`)

Dashboard slots declare `composition` on `SlotConfig` (required — omitting it is a type error).
The renderer owns field chrome; slots do not import `FormField`,
`FieldLayout`, `FieldAnatomyRegions`, or `CompositeGroup` — enforced by a madge walk on slot
entry modules (`*.slot.tsx`).

| Composition | Slot returns                                                | Renderer path                                           |
| ----------- | ----------------------------------------------------------- | ------------------------------------------------------- |
| `control`   | One interactive element (forwards `useFieldControlProps()`) | `buildFieldShellProps` + shared `FieldLayout`           |
| `group`     | `FormItem[]` / callback                                     | `FormItems` / row cluster — no private `setValue`       |
| `content`   | Preview, picker, nested-form host (`hostsNestedForm`)       | No field heading or region gap; parent group owns title |
| `effect`    | `null` (sync/registration in effects)                       | No wrapper — no DOM node, no stack gap                  |

Hand-placed `FormField` outside the slot graph remains the documented non-slot layer for bespoke
`useForm` screens. Slot inventory:
[form-slot-register.md](../../../apps/dashboard/docs/form-slot-register.md).

## Field anatomy & the a11y contract

Every field resolves to the same structure ([field.client.tsx](../src/components/field/anatomy/field.client.tsx)):

```tsx
import { Field, FieldLayout } from '@rpg/ui'
;<Field.Root id="email" error={error} hint="We never share it." required>
  <FieldLayout label={<Field.Label>Email</Field.Label>} control={<Input type="email" />} />
</Field.Root>
```

Centralized in `Field.Root` context:

- **Labelling** — `Field.Label` → `htmlFor`; `Field.Control` injects matching `id`.
- **`aria-describedby`** — follows visible helper text: below-label hints stay linked with the error id when invalid; below-control supporting text yields to the error id only.
- **`aria-invalid`** — on error; drives destructive styling via variant, not a prop.
- **Error** — `Field.Error` with `role="alert"` + `aria-live="polite"`.
- **Required** — visual `*` is `aria-hidden`; constraint lives in Zod.

**Info tooltip:** pass `info` to wrappers for a focusable `[i]` button with `aria-label`.

**Hint vs error.** Hints are guidance; errors are validation. Never encode required-ness as a hint.

**Typography ownership.** Presentation `size` flows from `Field.Root` (`data-field-presentation-size`)
or an explicit attribute on detached primitives — not per-node `text-style-field-*` modifiers. Field
labels use `fieldLabelVariants` (`ui-field-label`, optional `--copy` / `--placement-*`). Hints use
`fieldHintPresentationVariants` (`ui-field-hint`) on `Field.Hint` and `FieldHintText` — not generic
`Text` caption. Label-scale message copy uses `ui-field-summary` on `FieldSupportingText` and
`OptionalDisclosureInheritedLine` (`__leading` / `__value` for tone). Errors use `ui-field-error`.
Structural group chrome uses `ui-field-legend` and `ui-field-description` via
`resolveFormHeaderStackTypography`. See
[semantic-control-css.md#field-copy-blocks-phase-e](./semantic-control-css.md#field-copy-blocks-phase-e).
Size tables → [typography.md#field-copy-presentation-size-md--lg](./typography.md#field-copy-presentation-size-md--lg).
General page copy outside the field message track still uses `Text` supporting/caption.

Schema-owned controls inside a **slot** read the nearest `Field.Root` `controlSize` and
presentation size from the slot provider — do not pass a competing primitive `size` prop.

Adapters resolve effective hint presentation once. `Field.Root` stores that `hintPosition`. `FieldLayout`, `Field.Hint`, and `aria-describedby` read it. Do not pass a second position into `FieldLayout`.

| `hintPosition`          | Role                                   | When invalid                                   |
| ----------------------- | -------------------------------------- | ---------------------------------------------- |
| `below-label` (default) | Description / guidance under the label | Stays visible; error renders under the control |
| `below-control`         | Supporting text under the control      | Replaced by the field error (same slot)        |

**Who owns what.** Zod and React Hook Form own whether a value is invalid and the message text. `useFieldErrorPresentation` owns whether that message is visible. `resolveFieldHintPresentation` owns hint text. Inside an anatomy row, `resolveRowAwareFieldHintPresentation` forces `below-control` (settings rows keep `below-label`) before the adapter creates `Field.Root`. `Field.Root` owns the stored position, message ids, and `aria-describedby`: a below-label hint stays linked beside the error id; a below-control hint yields to the error id only. `FieldLayout` owns which region renders the hint. `Field.Hint` hides a below-control hint while an error is visible. Fieldset shells (`ChooseCountFieldShell`, chips outside a row) are the other single-position path: one `hintPosition` drives the legend, the message region, and `resolveFieldDescribedBy`.

**Hint placement.** `hintPosition`: `below-label` (default) or `below-control`. Pass it on the field adapter or `Field.Root`, not on `FieldLayout`.

### Field recommendations

Field-owned recommendations (summary copy, single inline quick-add, or a grouped outline list)
share one placement band: **below label/hint, above the control**. Cardinality does not change
placement — [`FieldLayout`](../src/components/field/anatomy/field-layout.tsx) owns the band via
`FieldLayoutRecommendation`.

```ts
type FieldLayoutRecommendation =
  | FieldRecommendationSummary
  | FieldRecommendation
  | FieldRecommendationGroup
```

#### Choice fields (select, chips, combobox)

Use one mutually exclusive input on [`SelectFieldConfig`](../src/form/field-config/choice-fields.types.ts),
[`ChipsFieldConfig`](../src/form/field-config/choice-fields.types.ts), and
[`ComboboxFieldConfig`](../src/form/field-config/choice-fields.types.ts):

| Input                         | Use                                                                                         |
| ----------------------------- | ------------------------------------------------------------------------------------------- |
| `recommendation`              | Static inline/group band for non-choice consumers (equipment collections, action choosers). |
| `recommendationResolve`       | Dynamic inline/group band.                                                                  |
| `choiceRecommendation`        | Static `{ kind: 'choice', source, values }` tied to option ids.                             |
| `choiceRecommendationResolve` | Dynamic choice payload; add comboboxes may also supply `choiceRecommendationActionBuilder`. |

Feature code owns eligibility (creature type, campaign options, selected values). The shared
[`projectChoiceRecommendation`](../src/form/recommendations/project-choice-recommendation.lib.ts)
resolver projects choice input to:

- **Select / chips** — noninteractive `FieldRecommendationSummary` in the band; select rows show a
  quiet **Recommended** trailing marker (disabled reasons win).
- **Add combobox** — summary and/or inline/group actions from the action builder; popup rows use
  **Recommended for {creature type}** supporting copy without rewriting genuine descriptions.

Never combine static and dynamic recommendation inputs, choice payloads with layout markup, or
chips `introText` for recommendation copy.

Pass resolved `FieldLayoutRecommendation` on [`FormField`](../src/components/field/anatomy/form-field.tsx),
[`FieldLayout`](../src/components/field/anatomy/field-layout.tsx), leaf wrappers, or through the
schema renderers above.

- **Not** a hint, description, placeholder, or validation message — do not repurpose `hint`.
- **Not** ad hoc combobox `metadata` for creature-type copy — use choice projection annotations.
- Recommendations stay in the label region even when `hintPosition` is `below-control` (hint
  remains in the message region under the control).
- Dynamic layout recommendations: `recommendationResolve: { dependsOn, recommendationWhen(values, ctx) }`
  where `ctx` exposes `setValue` / `getValues` for quick-add mutations.

**Collection recommendations.** For inventory-style hosts (e.g. monster equipment), render
[`FieldRecommendationGroupView`](../src/components/field/anatomy/field-recommendation.client.tsx)
with `placement="collection"` above the list or empty state. Same `FieldRecommendationGroup` shape;
the collection host owns recommendation → list spacing (`FieldRecommendationGroupView` internal
heading/action spacing only). Do not add sibling `FormItem` slots or monster-specific layout
wrappers for field-owned groups.

**Spacing ownership.** `FieldLayout` owns label → hint → recommendation → control gaps.
`FieldRecommendationGroupView` with `placement="field"` omits collection-only outer margin.

**Requirement:** every field must pass axe. See [AGENTS.md](../../../AGENTS.md) (WCAG 2.2 AA).

## Form density

Three jobs stay separate — do not mix boundary resolution, pure mapping, and consumption:

| Job                     | Role                                                                                                                                                         |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Boundary resolution** | Shells, `kind: 'group'`, and `kind: 'array'` write `FormSectionContext` (and may call the pure maps while writing).                                          |
| **Pure mapping**        | `resolveFormDensity` and `resolveFieldControlSize` — production code calls them only from a boundary or from the write path on `Field.Root`.                 |
| **Consumption**         | `useFormSectionRhythm()`, `useFieldPresentationSize()`, and the nearest `Field.Root` `controlSize` — consumers do not re-derive effective size from density. |

`headingScale` (`section` \| `subsection` \| `field`) is typography only. It is **not** an input
to density, rhythm, presentation size, or control size.

`<Form>`, `<TabbedForm>`, and `FormFieldStack` accept `density?: 'comfortable' | 'compact'`
(default `comfortable`). Standalone `FieldGroup` may pass `{ density: FormDensity }` so rhythm
and presentation size resolve together — separate `size` / `rhythm` props are not allowed.

| Boundary                                                                    | May declare `density`? | Default when omitted                                       |
| --------------------------------------------------------------------------- | ---------------------- | ---------------------------------------------------------- |
| Form shells (`Form`, `TabbedForm`, `FormFieldStack`, `FormSectionProvider`) | yes                    | `comfortable`                                              |
| `kind: 'group'`                                                             | yes                    | inherit parent                                             |
| `kind: 'array'`                                                             | yes                    | legend follows parent; item body defaults to **`compact`** |
| `kind: 'dependent'`, `kind: 'slot'`, `kind: 'row'`, `kind: 'columns'`       | no                     | inherit parent                                             |

**Provider map** — read the provider the boundary wrote for that region; do not reach above or
outside it:

- **Shell** — `Form`, `TabbedForm`, and `FormSectionProvider` unless `density` is set.
- **Group** — one child context wraps the whole `FieldGroup` (legend + body). Nested groups write
  their own provider.
- **Optional disclosure** — same group child context for collapsed add control and open legend.
- **Array** — outer provider carries presentation density for legend and add control; inner body
  provider carries compact item fields when `density` is omitted. Explicit array `density` aligns
  legend and items.
- **Slots** — `SlotFormItemSection` writes inherited slot context around the whole slot; nested
  schema fields write their own roots or group providers inside.

| `density`     | Sibling gap (`--form-stack-gap`) | Label → control   | Control scale (`sm` / `md`) |
| ------------- | -------------------------------- | ----------------- | --------------------------- |
| `comfortable` | `gap-6` (24px)                   | `gap-y-1.5` (6px) | `md`                        |
| `compact`     | `gap-4` (16px)                   | `gap-y-1` (4px)   | `sm`                        |

`FormRhythmStack` and `fieldStackRhythmVariants` take a required `rhythm` — no default variant.
Context-owned stacks use `useFormSectionRhythm()` instead of passing rhythm manually.

**Schema-owned control size (root wins):** registered renderers and `composition: 'control'` slots
write `controlSize` on `Field.Root` once (`resolveFieldControlSize` at the boundary). Controls
under that root consume the nearest root value. An explicit primitive `size` prop is **ignored**
inside a root — it does not outrank `controlSizeOverride`. Primitives outside any `Field.Root`
default to `DEFAULT_FIELD_SIZE` (`md`) or an explicit `size` prop. They do not call
`useFieldControlSize()` or `resolveFormDensity`.

**Leaf escape hatch:** `controlSizeOverride` on a field config changes control height only —
not sibling rhythm. Rare; prefer section `density`. Production usage is intentionally
count-guarded (campaign name `lg` today).

**Renderer write path:** `resolveFieldRenderConfig` / control-slot renderers call
`resolveFieldControlSize` once when opening `Field.Root`. Do not combine `controlSizeOverride`
with `resolveFormDensity` in leaf render paths.

**Hand-built slot chrome:** optional-disclosure add/clear buttons and similar non-field controls
may use `useFieldControlSize()` for button geometry. Interactive widgets that register as schema
fields apply `useFieldControlProps().controlSize` (or the same root read) — not a freestanding
`size` prop on the primitive.

**Standalone editors:** hand-built surfaces outside the schema graph may wrap regions in
`FormSectionProvider` or pass `density` on standalone `FieldGroup` instead of re-deriving rhythm
and size per primitive.

**Array density split:** when an array omits `density`, the section legend and add control follow
parent presentation density; item fields and item stack rhythm use compact body context. Item
controls use `defaultControlSize: 'sm'` until the array sets `density` explicitly (which aligns
header, body, and context). See
[sizing-and-spacing.md](./forms/sizing-and-spacing.md#array-section-density-header-vs-body).

**Presentation vs control:** `Field.Root` / `FormField` `size` is presentation (labels, hints).
`controlSize` on the root sets control geometry for schema-owned descendants.

Dense chip fields stack full-width — don't cram many options into a `FieldRow`.

Spacing tokens, `width`, `digits`, row layouts: [sizing-and-spacing.md](./forms/sizing-and-spacing.md).

## Authoring helpers

Optional identity helpers in `@rpg/ui/form` improve editor completion without changing
the renderer. Plain object literals remain fully valid.

| Helper                        | Use for                                           |
| ----------------------------- | ------------------------------------------------- |
| `defineForm()`                | Top-level `fields` passed to `<Form>` or a tab    |
| `defineFormItems()`           | Reusable sections (tab panels, exported builders) |
| `defineArrayField()`          | `kind: 'array'` — repeatable lists                |
| `defineSelectField()`         | `type: 'select'`                                  |
| `defineStackField()`          | `kind: 'stack'` — controller + dependents         |
| `defineColumnsField()`        | `kind: 'columns'` — side-by-side stacks           |
| `defineGroupField()`          | `kind: 'group'` — fieldset subsection             |
| `defineComboboxField()`       | `type: 'combobox'`                                |
| `defineInlineSentenceField()` | `type: 'inlineSentence'`                          |
| `defineDiceFormulaField()`    | `type: 'diceFormula'` — XdY + tail operand        |

Simple leaf types (`text`, `number`, `checkbox`, …) do not need helpers.

**VS Code snippets** (`.vscode/form.code-snippets`): `form-def`, `form-items`, `form-array`,
`form-group`, `form-stack`, `form-columns`. Snippet comments reference inventory const names (`FIELD_WIDTHS`,
`SEMANTIC_SURFACE_TONES`) — import from `@rpg/ui/form` when using those tokens in code.

JSDoc on complex configs in [field-config/](../src/form/field-config/) documents
common options, defaults, and allowed values — especially `ArrayConfig.item.surface`.

Layer map (imports flow one way): `field-options`, `field-visibility`, `field-dynamic.types`,
`field-base.types` → leaf `*.types.ts` + `field-config.types` → `form-item.types` → runtime
`*.lib.ts` → `index.ts` barrel.

### Vocabularies and hover documentation

Closed token sets are exported as const inventories from `@rpg/ui/form`:

| Export                        | Use                                        |
| ----------------------------- | ------------------------------------------ |
| `FIELD_WIDTHS`                | `BaseFieldConfig.width`                    |
| `SEMANTIC_SURFACE_TONES`      | `item.tone`, `dependents.tone`             |
| `DICE_FORMULA_TAIL_OPERATORS` | `DiceFormulaFieldConfig.modifierOperators` |

Types derive from inventories; CVA class maps use `satisfies Record<…>` for compile-time
parity. JSDoc on `BaseFieldConfig` and variant interfaces explains semantics and defaults —
review manually when authoring contracts change.

### No migration policy

Existing `*-form-fields.ts` modules stay as plain object literals. Adopt `define*` helpers and
VS Code snippets only in **new** modules or when you are already touching a file for other
reasons. There is no repo-wide migration to helpers — they exist for completion and readability,
not as a renderer requirement.

## Container kinds

| `kind`    | Purpose                          | Detail                                              |
| --------- | -------------------------------- | --------------------------------------------------- |
| `group`   | Named fieldset subsection        | [containers.md](./forms/containers.md#groups)       |
| `row`     | Horizontal siblings              | [containers.md](./forms/containers.md#rows)         |
| `columns` | Side-by-side vertical stacks     | [containers.md](./forms/containers.md#columns)      |
| `stack`   | Layout column (dependent stacks) | [containers.md](./forms/containers.md#stacks)       |
| `array`   | Repeatable `useFieldArray`       | [containers.md](./forms/containers.md#array-fields) |
| `slot`    | Custom `render()` region         | [containers.md](./forms/containers.md#slot-fields)  |

Collapsible sections, separators, nested groups: [containers.md](./forms/containers.md).

Structured master–detail consumers check active bindings before mounting a region
or an instantiated array item. A custom slot declares its relative exclusive
paths with `boundNames`, its same-region companion paths with
`sharedBindingNames`, or an empty `boundNames` list for read-only content.
The slot name identifies the render entry. Issue routing uses its own
`issuePaths` declaration. See the [dashboard slot register](../../../apps/dashboard/docs/form-slot-register.md#structured-row-binding-declarations).

## Optional disclosure structure

**Phase 6 ownership:** composition, binder, presence, and adapter lanes — plus the single
compatibility declaration — live in
[optional-disclosure-ownership.md](./forms/optional-disclosure-ownership.md). Group path/clear
holdouts for migration: [optional-disclosure-group-inventory.md](./forms/optional-disclosure-group-inventory.md).

Field config, `intent`, `labeled` / `summary`, and the shared action resolver (optional-disclosure
add/edit/clear actions, label-scale summary): [field-types.md](./forms/field-types.md#optional-disclosure-optionaldisclosure).

| State  | Leaf field                                                               | `kind: 'group'` + `optionalDisclosure`                          |
| ------ | ------------------------------------------------------------------------ | --------------------------------------------------------------- |
| Closed | `renderRegisteredField` → `buildFieldPresenceRegions` (collapsed chrome) | `FieldGroup` + `useGroupFieldPresenceCommands` (collapsed UI)   |
| Open   | `renderRegisteredField` → `FormField` / `FieldLayout` + open chrome      | `FieldGroup` + `legendAction` + `useGroupFieldPresenceCommands` |

Leaf optional fields share one binder path: `renderRegisteredField` wires RHF, `useValueCommands`,
and presence chrome; `buildFieldPresenceRegions` supplies collapsed heading/control affordances.
**Groups** always render through `FieldGroup`; seed, clear, and legend actions go through
`useGroupFieldPresenceCommands` (not a second field shell). Add/clear and summary typography are
shared primitives (`OptionalDisclosureAction`, inherited-line copy). When `sourcePreview` is set, the open
shell renders that read-only block above the editor (leaf anatomy stack) or, for groups, inside an
anatomy wrapper with section-rhythm field stack beneath it — not as the first spaced sibling in the
section rhythm bucket. It is display-only and never serializes.

**Deferred:** Merging open **groups** into the same structural component as leaf open disclosures is
not planned — leaf open chrome does not own fieldset legend or group body spacing.

### Message-track semantics

Field anatomy splits **layout regions** from **message-track roles**. Regions live in
[`field-anatomy-regions.tsx`](../src/components/field/anatomy/field-anatomy-regions.tsx); copy inside the
message region must use the semantic primitives below — not ad-hoc `Text`, raw `<p>`, or unstyled
strings.

| Anatomy region       | Message-track role              | Primitive / API                                                                 | Notes                                                                                                                                                                     |
| -------------------- | ------------------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `FieldLabelRegion`   | Label                           | `Field.Label`, `fieldLabelVariants`                                             | Semibold; pairs with `htmlFor`                                                                                                                                            |
| `FieldMessageRegion` | Hint (guidance)                 | `Field.Hint`, `FieldHintText`, field config `hint` on `FormField`               | Smaller, muted; below-label or below-control per `hintPosition`                                                                                                           |
| `FieldMessageRegion` | Error (validation)              | `Field.Error`, `FieldErrorText`, validation on `renderRegisteredField`          | Destructive; open disclosure: suppresses below-control `hint`                                                                                                             |
| `FieldMessageRegion` | Supporting / summary copy       | `FieldSupportingText`, disclosure `summary` → `OptionalDisclosureInheritedLine` | **Label px ladder**, normal weight, foreground (leading muted when split); optional disclosure uses `spacing="rhythm"` — no region `has-[*]:pt-*`, stack gap owns spacing |
| `FieldMessageRegion` | Custom composition              | Hoisted row feedback (optional disclosure in anatomy rows)                      | `ReactNode` on the disclosure message track — wrap label-scale strings in `FieldSupportingText`                                                                           |
| `FieldControlRegion` | (control chrome, not copy role) | inputs, add/clear actions                                                       | Uses `controlSize`, not presentation `size`                                                                                                                               |

**Optional disclosure leaf copy** (`renderRegisteredField` / `buildFieldPresenceRegions`) maps to the same contract:

| Source                           | Role                                                         | Renderer                                                     |
| -------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------ |
| `summary` / collapsed chrome     | Collapsed inherited context (and open `sourcePreview` lines) | `OptionalDisclosureInheritedLine` at presentation `size`     |
| `hint` on field config           | Field guidance while open                                    | `FieldHintText` on `FormField`                               |
| validation presentation          | Validation while open                                        | `FieldErrorText`; takes precedence over below-control `hint` |
| hoisted `hint` / `error` in rows | Row-aligned disclosure feedback                              | Message track on the presence header row                     |

Do not duplicate the same copy on a below-control `hint` and a hoisted row message. Precedence while open: `error` suppresses
below-control `hint` (same convention as leaf `Field.Root`).

#### Presentation `size` vs `controlSize`

On optional disclosure leaf fields (`renderRegisteredField` → `FormField`) and open `FieldGroup` shells:

- **`size`** — presentation scale for label, `hint`, `error`, supporting/summary copy, and
  message-region rhythm. In dashboard slots, resolve with
  [`useFieldPresentationSize`](../src/form/context/form-section.context.tsx) from section density.
- **`controlSize`** — add/edit/clear action geometry only; defaults to presentation `size` when
  omitted on the shell. Resolve with `useFieldControlSize()` for those chrome buttons only — not
  for schema `Input` / `Select` children, which read the root `controlSize` written by the renderer.

Passing only `size={controlSize}` mis-scales labels and hints when control height is overridden.

#### Hoisting (anatomy rows)

When an optional field is **open inside a `FieldRow`**, below-control hints and errors on the
nested leaf would sit under the inner control, not the disclosure header. Schema renderers hoist
`hint` / `error` to the disclosure message track instead. Below-label hints stay on the leaf field.
Do not duplicate hoisted copy in `message`.

#### Anti-patterns

| Avoid                                                                           | Prefer                                                                               |
| ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Plain string or unstyled text in `message`                                      | `hint="…"` for guidance; `FieldSupportingText` inside `message` for label-scale copy |
| `Text variant="caption"` (or `supporting`) as field guidance under a disclosure | `hint` → `FieldHintText`                                                             |
| Guidance strings on `summary`                                                   | `summary` for inherited context only; guidance on `hint`                             |
| `size={controlSize}` without presentation `size`                                | `size={useFieldPresentationSize()}`, `controlSize={useFieldControlSize()}` in slots  |

Typography detail for summary vs label and hint →
[typography.md](./typography.md#field-summary-copy-ui-field-summary).

## Renderer ownership

`FieldRenderer` resolves chrome, options, hints, sizes, and text-suggestion strings once.
It does not bind React Hook Form. Four families own registration:

- **Standard** — one controller and progressive blur/change validation. Scalar disclosure wraps that binding.
- **Select** — its own controller, without progressive validation. It owns array filtering, read-only commit, and select disclosure, and consumes the parent resolution.
- **Text suggestions** — its own controller, without progressive validation, including when wrapped in disclosure. Suggestion strings come from the parent resolution.
- **Multi-controller** — `inputSelect`, `inputUnit`, `levelRange`, `inlineSentence`, `inlineChooseCount`, `chooseFromChips`, `joinedPair`, and `rollValue`. Each keeps its own controllers.

Leaf chrome goes through `buildFieldShellProps`. `size` is field presentation and `controlSize` is control geometry; an omitted `controlSize` falls back to `size`. `disabledWhen` is applied on the resolved config for every family and does not unregister the field.

Intentional sizing exceptions: file dropzones have no control scale; radio item glyphs and radio-card density stay on their own props; editable-grid geometry is fixed by the grid primitive.

Still deferred: `hintIcon` beyond the number stepper; `invalid`, `describedBy`, and refs on dice formula and editable grid; progressive validation for select, text suggestions, and multi-controller fields; joined-pair shell copy stays on the start path.

## Specialized field types

Rich text, combobox, editable grid, dice formula, chips, input unit/select, etc.:
[field-types.md](./forms/field-types.md).

Config union source of truth: [field-config/](../src/form/field-config/) (`FieldConfig` in
[`field-config.types.ts`](../src/form/field-config/field-config.types.ts); barrel
[`index.ts`](../src/form/field-config/index.ts) preserves `./field-config` imports).

## Validation — contracts-first

Action-runner, content commit, adoption, and repository guards →
[form-validation-lifecycle.md](./form-validation-lifecycle.md).

Zod schemas live in `@rpg/contracts` — single source of truth for client and server.
**Never redefine domain shapes in apps.**

`select` and single `chips` controls always emit **string** option values in RHF.
Dashboard content forms coerce numeric contract fields at the form-schema layer
(`formSelectNumberSchema` in
[`form-lib-conventions.md`](../../../apps/dashboard/docs/form-lib-conventions.md#numeric-selects-and-contract-number-fields))
— not via a UI `valueKind`.

```tsx
import { CreateCampaignInput } from '@rpg/contracts'
;<Form schema={CreateCampaignInput} fields={fields} onSubmit={onSubmit} />
```

`<form noValidate>` — RHF + Zod own validation messages.

### Default error messages

Schemas stay message-free. `makeResolver` builds a field-aware error map
(`makeFieldErrorMap`) that formats raw Zod issues (`invalid_type`, `too_small`,
`invalid_format`, `invalid_value`, `invalid_union`, …) into shared boilerplate
copy from `@rpg/contracts` (`fieldValidationMessages`), interpolating the field's
configured `label` — e.g. `z.number().min(1)` on a field labeled `Level` renders
`Level must be at least 1.` Multi-select chips/combobox fields use
`Choose at least one {item}.`; repeatable array containers use their `legend`
(or `itemHeader` for singular item copy: `Add at least one grant.`). Registered paths always
receive catalog copy; a last-resort `{label} is invalid.` catch-all covers
unhandled issue codes. Custom `.refine` / `superRefine` messages always win.
**Unregistered** paths use unlabeled catalog fallbacks (`This field`, `item`) —
UI parses (`makeResolver`, `safeParseWithFieldErrors`) never surface Zod's
English defaults. See `field-error-map-fixture.stories.tsx` for a synthetic form
covering each edge case. Tiers, naming, and copy style →
[packages/contracts/docs/validation-messages.md](../../contracts/docs/validation-messages.md).

### Issue routing (`prepareFormIssues`)

Every Zod issue is routed to exactly one **claim** before controls read it. Registry
entries have a role: `control` (bound field), `slotOwner` (a slot that declares
`issuePaths`), `hostSlot` (a slot with no issue paths), or `array` (the array
container). Lookup tries each concrete array index before the `*` key.

Claim order: exact `control` or `slotOwner` → slot `issuePaths` ownership → ancestor
or descendant `control` / `slotOwner` → row → form. An array root claims only an
issue on its own path (`too_small`). Host slots never claim descendants. An issue
on an unregistered object uses the first descendant control's label. Roll and
dice atoms are label-only, so `dice.count` and `dice.faces` both claim the roll
control.

Tab badges, row badges, array legends, and the tabbed error summary all count
**distinct claim targets**. A control shows a message only when routing claimed
that path.

- `useFieldIssue` / `useSlotIssues` — routed messages for leaves and slots.
- `ArrayItemConfig.resolveFields` — per-row field trees for master-detail badges,
  `makeFieldErrorMap`, and routing (heterogeneous array rows).
- `collectIssueClaimReport` — publish/draft claim audits in tests (`allowFormIssueRoutingFallback`
  opts out of the Vitest non-control guard). `expectIssuesClaimedByControls` fails
  when a field-severity issue does not land on a `control`, a `slotOwner`, or the
  array path that owns that issue.

### Field copy — placeholders and instructions

Linguistic templates (`Choose …`, choice-count hints) live in
`@rpg/contracts/form-copy`. Presentation orchestration lives in `@rpg/ui/form`:

| Layer                                     | Owns                                                                                                              |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `@rpg/contracts/form-copy`                | `FieldNoun`, `resolveChoicePlaceholder`, `resolveAddPlaceholder`, `resolveSearchPlaceholder`, `choiceCountPhrase` |
| `@rpg/ui` `resolveFieldPlaceholder`       | Choice vs add intent, compact unset (`—`), presentation/digits inference                                          |
| `@rpg/ui` `resolveFieldSearchPlaceholder` | Combobox panel search — always `Search {plural}…` from `noun`                                                     |

**Closed-state copy** (when config omits an explicit `placeholder`):

| Intent                | Config                                             | Result                                                  |
| --------------------- | -------------------------------------------------- | ------------------------------------------------------- |
| Choice (default)      | `closedPlaceholderIntent` omitted or `'choice'`    | Single → `Choose a {noun}…`; multi → `Choose {plural}…` |
| Add-to-collection     | `closedPlaceholderIntent: 'add'` + required `noun` | `Add {singular}` (no ellipsis)                          |
| Compact single-select | `digits` or `presentation: 'compact'`              | `—` (choice intent only)                                |

**Search** (combobox panel): omit `searchPlaceholder`; set **`noun`** (never infer from `Add …` action labels). Dashboard conventions → [form-lib-conventions.md](../../../apps/dashboard/docs/form-lib-conventions.md).

Explicit `placeholder` on field config always wins. Do not hand-author `—` in
dashboard form modules — set `digits` on narrow selects or `presentation: 'compact'`.

### Verifying validation messages in tests

Co-located form tests import helpers from `@rpg/ui/form/test-utils`:

| Helper                                                          | Purpose                                                                                |
| --------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `assertFieldPathsRegistered(fields)`                            | Every `flattenFields` leaf path resolves in the error-map registry                     |
| `assertRegistryCoverage(schema, fields, opts?)`                 | Schema leaf paths are registered (use `exemptPaths` for slug, slot tabs, grant unions) |
| `assertInvalidSubmitUsesRefinedMessages(schema, fields, opts?)` | Invalid payloads produce no Zod-default copy; optional `catchAllWhitelist`             |
| `expectNoDefaultZodMessages(messages)`                          | Standalone detector for `Invalid input`, `Too small:`, etc.                            |

Pass a targeted `invalidValue` when `{}` parses successfully or triggers unrelated
paths (tabbed forms, equipment kinds). Master-detail sub-forms (trait rows,
starting-equipment options, …) get their own `*-form-validation.test.ts` cases.

Contract enums → `toOptions` with a label map keyed by the enum type:

```ts
import { toOptions } from '@rpg/ui/form'
{ type: 'chips', name: 'playStyle', label: 'Play Style',
  options: toOptions(PLAY_STYLES, PLAY_STYLE_LABELS) }
```

## Conditional fields

```ts
{
  type: 'text',
  name: 'familiarName',
  label: 'Familiar name',
  required: true,
  visibility: {
    dependsOn: ['hasFamiliar'],
    visibleWhen: (values) => values.hasFamiliar === true,
  },
}
```

- `dependsOn` — exact field names the predicate reads (`useWatch`, not whole-form re-render).
- Hidden → control unmounts, value clears (`shouldUnregister`).

`<Form>` hardcodes `shouldUnregister: true`. Unmounting a control drops its value, which is what hidden conditionals, optional disclosures, and array-item fields rely on. `<TabbedForm>` does not pass the flag, so React Hook Form keeps the default value tree, including structural values that have no mounted input. Inactive tabs stay mounted. Spell, monster, class, and species editors use `<TabbedForm>` and depend on that retention. Clear obsolete data with `unregister`, `setValue(undefined)`, field-array mutators, or the editor's normalizer.

Nested `useFieldArray` under `shouldUnregister: true` is unsupported. The array mount writes its path into an empty value store and can drop unregistered siblings. Do not mount outcome or effect lists on `<Form>`. There is no per-form flag to change this. A configurable policy, and moving other `<Form>` consumers, is deferred.

**Hidden = not required.** Resolver strips hidden keys before validate/submit.

> Caveat: strip uses Zod `.omit` on plain objects. Refined/transformed schemas can't omit —
> hidden fields still validate. Keep schemas plain or gate rules yourself.

Array item conditionals use **relative** `dependsOn` names — see
[containers.md](./forms/containers.md#conditional-fields-in-items). Prefix with `../` to watch a
parent path segment from a nested array item; use multiple hops to reach a grandparent row
(e.g. `../../level` inside `features.0.grants.0` watches `features.0.level`).

## `useSubmitHandler` — form-level error adapter

`useSubmitHandler` lives in `@rpg/ui/form` and is the shared wrapper for async submit
callbacks. It clears stale root errors, awaits the callback (preserving RHF `isSubmitting`),
maps thrown errors to the `formError` string passed to `<Form>`, and **rethrows by default**
so callers can gate success chrome on a rejected submit Promise. Opt into absorbed failures
with `absorbErrors: true` only when a consumer intentionally treats failure as a resolved
submit.

```tsx
const { mutateAsync, isPending, isSuccess } = useCreateDomainThing()
const { onSubmit, formError } = useSubmitHandler({
  submit: async (values, form) => {
    const result = await mutateAsync(buildInput(values))
    form.reset(defaultValues)
    setOpen(false)
    navigate(detailPath(result.id))
  },
  fallbackMessage: 'Could not create …',
  mapError: (error) => (isApiError(error) ? error.message : undefined),
})
```

**Owns:** clear-on-submit, await callback, `formError` mapping.

**Does not own:** mutation hooks, toasts, navigation, query invalidation, or field-level
`form.setError` (the submit callback may call those directly).

### Create-in-dialog recipe

```tsx
<Form
  onSubmit={onSubmit}
  formError={formError}
  footer={(form) => (
    <FormSaveFooter
      pending={isPending || form.formState.isSubmitting}
      isSuccess={isSuccess}
      submitLabel="Create …"
    />
  )}
/>
```

Canonical pending expression: `mutation.isPending || form.formState.isSubmitting`. Do not
add a helper unless additional pending sources appear (uploads, transition locks, etc.).

### External footer `requestSubmit` parity

When footer actions render outside the form element (`FormShellFooterSlot`, modal shell footers),
`FormShellSubmitButton` prefers `FormShellFooterModel.requestSubmit` — the **same function
reference** registered by `SchemaFormElement`, not a reconstructed wrapper. Inline footers use
`useSchemaFormSubmit().requestSubmit`; external footers use the published model reference. Both
paths invoke identical draft invalid-submit behavior (focus, expand, tab navigation).

Fallback: native `form={formId}` submit when no model reference is available (legacy shells).

### Client submit vs API idempotency

`FormSaveFooter` + `isSubmitting` + `mutation.isPending` prevent double-submit through the
supported UI path. Network retries, duplicate tabs, or timeout retries after a successful
request are **not** guaranteed — API idempotency keys remain a separate safeguard.

## Submit & server errors

`onSubmit(values, form)`:

- **Form-level:** `formError` prop → `role="alert"` above fields.
- **Field-level:** `form.setError('name', { message: '…' })` in `onSubmit`.

```tsx
<Form
  schema={schema}
  fields={fields}
  formError={formError}
  onSubmit={async (values, form) => {
    try {
      await save(values)
    } catch (err) {
      if (isFieldError(err)) form.setError(err.field, { message: err.message })
      else throw err
    }
  }}
/>
```

## Default kinds

A displayed suggestion, a rules fallback, and a stored value are different.

- **Authored values** are in React Hook Form before the control mounts. Create them on the entity or row. Do not wait for the field to mount, and do not refill a value the author cleared.
- **Rules-derived values** stay out of the form until the author chooses one. Readers use the shared rules resolver. A select may show that fallback as a `placeholder`. Mounting the control does not store it. Choosing the same number does store it.
- **Presentation suggestions** are placeholders or an explicit action such as Add dice. `rollValue` does not write `defaultCount` / `defaultFaces` into `defaultValues` or into form state on render. Optional rolls with no stored dice show Add dice. Required rolls always show count and faces editors with empty placeholders until the author sets values. When the author sets **count** without choosing die size, the field commits `defaultFaces` (from field config, else 6) so stored authoring values match the suggested die shown in the control. Changing die size still writes explicitly. Persisted partial rolls loaded from storage stay partial until the author edits count.

Weapon damage rolls and spell effect rolls still use that display contract. Seeding those rows at creation is a follow-up. Closed optional disclosures stay absent until their add action runs `seedWhen`.

## The RHF boundary

**Primitives never import `react-hook-form`.** They take `error?: string` and standard
`value`/`onChange`.

`<Form>` ([form.client.tsx](../src/form/shells/form.client.tsx)) owns RHF: `<form>` + `FormProvider`,
synthesized `defaultValues`, per-field `FieldRenderer` (`useController`), and a
`type → wrapper` registry ([field-renderer.client.tsx](../src/form/renderers/field-renderer.client.tsx)).

**Custom controls:**

1. **Registry** (reusable): add `FieldType`, `*FieldConfig`, adapter entry in field-config +
   field-renderer.
2. **One-off:** your own `useForm` + `Controller`, pass `error={fieldState.error?.message}`.

> Radix controls thread `onBlur` but not ref — auto-focus-first-error limited to text/number.

## Wizard, footers, FormCard

- **Wizard:** `<WizardStepForm>` — flat step values; map to API in `onComplete`.
- **Footer:** `FormSaveFooter` / `FormFooterActions`; `<Form stickyFooter>` or `<TabbedForm>`.
- **FormCard:** card chrome + child `<Form>`; `contentClassName={formCardContentClass}`.

Detail and examples: [patterns.md](./forms/patterns.md).

## Composition geometry regression

Maintained inventory of form-anatomy foundation guards. The authoritative machine-readable
list lives in [`form-anatomy-regression-inventory.ts`](../src/storybook/form-anatomy-regression-inventory.ts).
Consumer dispositions: [form-anatomy-consumers.md](./forms/form-anatomy-consumers.md).
Production screenshots (dashboard-owned):
[`apps/dashboard/docs/forms/baselines/form-anatomy/`](../../../apps/dashboard/docs/forms/baselines/form-anatomy/README.md).

### Storybook geometry (PR job)

- Gallery: `Internal/Forms/Composition/Gallery` — tagged `form-composition-geometry`.
- Probe + vacuous-pass guard: [`form-composition-geometry.ts`](../src/storybook/form-composition-geometry.ts).
- Test-runner hook: [`test-runner.ts`](../.storybook/test-runner.ts) writes `.tmp/form-composition-geometry/current/<storyId>.json`.
- **CI:** [`.github/workflows/storybook-a11y.yml`](../../../.github/workflows/storybook-a11y.yml) sets `FORM_COMPOSITION_GEOMETRY_ENFORCE=1` for `@rpg/ui` only.
- **CSS-zoom deferral:** `Zoom200Comfortable` and `Zoom400Comfortable` add `form-composition-geometry-deferred` so enforce still records JSON but does not fail the job on zoom geometry regressions.

Local enforce (non-zoom):

```bash
pnpm --filter @rpg/ui build-storybook --quiet
FORM_COMPOSITION_GEOMETRY_ENFORCE=1 pnpm --filter @rpg/ui test-storybook:ci
```

### Negative fixtures (gallery + Vitest)

| Guard                        | Enforcement                                                           | Negative                                                   |
| ---------------------------- | --------------------------------------------------------------------- | ---------------------------------------------------------- |
| Heading import boundary      | `form-heading-row.import-boundary.test.ts`                            | `form-composition-heading-leak-negative.tsx`               |
| Heading row anatomy          | `form-heading-row.guards.test.tsx`                                    | `form-composition-heading-leak-negative.tsx`               |
| Region participation         | `field-region-participation.lib.test.ts`                              | `form-composition-participation-fake-control-negative.tsx` |
| Canonical composition        | `assert-canonical-field-composition.test.ts`                          | `rejected-architecture.fixtures.ts`                        |
| Spacing edges                | `form-composition-spacing.guards.test.ts`                             | `#negative-copy-band` inline harness                       |
| Message region / derivedMeta | `form-heading-row.guards.test.tsx`                                    | `form-composition-peer-display-negative.tsx`               |
| Cross-contract               | `form-anatomy-regression-inventory.test.tsx`                          | `form-composition-cross-phase-negative.tsx`                |
| Vacuous pass                 | `test-runner.ts` + `form-composition-geometry.vacuous.guards.test.ts` | empty canvas harness                                       |

Deliberate-failure Storybook stories use `storybook-test-runner-skip`; Vitest and inventory tests own enforcement.

### Dashboard navigation (not in `@rpg/ui`)

- [`content-schema-form-shell-navigation.test.tsx`](../../../apps/dashboard/src/features/content/lib/forms/shells/layout/content-schema-form-shell-navigation.test.tsx)
- [`form-unsaved-changes-guard.test.tsx`](../../../apps/dashboard/src/lib/form-unsaved-changes-guard.test.tsx)

Historical audit pack (pre-fix baselines, waivers): [archive/form-anatomy-recovery-phase0/](./archive/form-anatomy-recovery-phase0/README.md).

## Storybook

**Master-detail campaign access (dashboard):** multi-setting rows open a staged modal
(`MasterDetailStagedAccessDialog`) with **Cancel** / **Apply**. The isolated draft commits
only to the selected row’s `namePrefix` on Apply; simple boolean rows use the overflow
menu switch without a dialog. `FieldGroupDialogDisclosure` `commitMode: 'staged'` is
reserved for future shared-form staging; master-detail uses the dashboard host today.

Runnable recipes beat copying from docs. Start at `Forms/Form`, `Forms/TabbedForm`, and
`FieldRow/*` in UI Storybook (`:6006`).

## Further reading

| Doc                                                                | Contents                                               |
| ------------------------------------------------------------------ | ------------------------------------------------------ |
| [field-types.md](./forms/field-types.md)                           | richtext, combobox, editableGrid, chips, inputUnit, …  |
| [containers.md](./forms/containers.md)                             | group, row, columns, stack, array, slot                |
| [heading-hierarchy.md](./forms/heading-hierarchy.md)               | heading tiers, labelVisibility, migration notes        |
| [semantic-copy.md](./forms/semantic-copy.md)                       | hint, heading, summary, and display copy ownership     |
| [fieldset-legend-contract.md](./forms/fieldset-legend-contract.md) | fieldset name, hint, and action DOM ownership          |
| [sizing-and-spacing.md](./forms/sizing-and-spacing.md)             | size, width, digits, rhythm tokens                     |
| [form-anatomy-consumers.md](./forms/form-anatomy-consumers.md)     | production dispositions and intentional exceptions     |
| [patterns.md](./forms/patterns.md)                                 | TabbedForm chrome, FormCard, wizard, Storybook index   |
| [form-validation-lifecycle.md](./form-validation-lifecycle.md)     | Evaluator, content commit, guards, retired APIs        |
| [field-config/](../src/form/field-config/)                         | Config types — primitives → leaves → containers → libs |
| [README.md](../README.md)                                          | Package overview, wizard pattern                       |
