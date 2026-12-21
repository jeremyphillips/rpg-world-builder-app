# Design tokens

Color system for `@rpg/ui`. SSOT for Layer 1 inventory and parity rules:
[`src/styles/tokens/palette-inventory.md`](../src/styles/tokens/palette-inventory.md).

**When to use what** (inline layout vs BEM semantic CSS vs CVA, component ownership):
[AGENTS.md](../../../AGENTS.md#styling-conventions) and [ui-architecture.md](./ui-architecture.md).
This document covers token layers, surfaces, and color mechanics — not full styling policy.

Storybook catalog: **Design tokens → Color palette** (`color-palette.stories.tsx`).

Visual vocabulary (tone, emphasis, chrome): [visual-vocabulary.md](./visual-vocabulary.md).

Viewport and container breakpoints, including `@variant`: [breakpoints.md](./breakpoints.md).

## Three layers

```text
Layer 1  palette-light.css / palette-dark.css   --palette-*   (oklch SSOT)
Layer 2  semantic-light.css / semantic-dark.css --background, --field-control-*, …
Layer 3  globals.css (import order) + tokens/tailwind-theme.css @theme + *.utilities.css  bg-*, text-*, border-input, …
         component *.variants.ts + *.css        CVA API; semantic presentation where migrated
```

**Components consume Layer 2 / Tailwind utilities only** — never `--palette-*` in UI code.

Layer 2 color roles map to `var(--palette-…)`, `var(--<other-layer-2-role>)`, or
`color-mix` of those roles toward a **concrete surface** (not `transparent`). No raw
color literals and no references to component recipes (`--catalog-picker-row-surface`,
`--surface-raised-shadow`) inside generic semantic role definitions.

## Anchors vs derived scales

Layer 1 neutrals split into **authored anchors** (canvas, panel, field plane, primary ink)
and **formula-derived scales** (wash ladder, muted/disabled text, generic borders, field
strokes). Ratios may differ by theme; role names do not.

Derived roles resolve to **final usable colors** — consumers do not stack `/NN` alpha on them.

See [`palette-inventory.md`](../src/styles/tokens/palette-inventory.md) for the full inventory.

## Ladder vs recipe

| Consumer                      | Consumes          | Examples                                                          |
| ----------------------------- | ----------------- | ----------------------------------------------------------------- |
| Generic containers / grouping | Global **ladder** | `bg-surface-muted`, `border-border-subtle`                        |
| Repeated interaction states   | Named **recipes** | `hover:bg-row-hover`, `bg-control-selected`, `bg-segmented-track` |

Do **not** construct layout, selection, callout, or chrome surfaces by applying arbitrary alpha
to semantic color utilities (`bg-muted/30`, `border-border/60`, …).

Recipes are the public contract; ladder steps are implementation details recipes may alias.

## Surface hierarchy

Neutral muted ink and quiet borders mix toward inherited `--surface-current` (default
`--background`). Surface-establishing shells rebind the plane via
`establishSurfaceCurrent(plane)` — a composition-only helper with no policy branching.
Descendants consume semantic chrome tokens only (`text-muted-foreground`,
`border-border-subtle`, …); they never need to know which parent surface variant they
sit on.

Tailwind utilities for surface-relative chrome (`text-muted-foreground`, `border-border`,
etc.) are custom `@utility` definitions in `surface-relative-chrome.utilities.css` so
`color-mix(… var(--surface-current))` evaluates on the element. Layer 2 `--muted-foreground`
/ `--border-*` roles remain for `var()` probes; do not bridge them through `@theme inline`
`--color-*` aliases.

| Role        | Utility             | Meaning                                                             |
| ----------- | ------------------- | ------------------------------------------------------------------- |
| Base        | `bg-background`     | Page canvas                                                         |
| Panel       | `bg-card`           | Warm elevated panels                                                |
| Subtle wash | `bg-surface-subtle` | Barely visible grouping; primary filter chrome, utility bar         |
| Faint wash  | `bg-surface-faint`  | Lightest panel wash                                                 |
| Muted wash  | `bg-surface-muted`  | Standard secondary panel / chrome                                   |
| Strong wash | `bg-surface-strong` | Dense neutral chrome (not brand/selected meaning)                   |
| Sunken      | `bg-sunken`         | Recessed / inset fill — pair with `shadow-surface-sunken` for wells |

`shadow-surface-raised` and `shadow-surface-sunken` are Layer 2 recipes (`--surface-raised-shadow`,
`--surface-sunken-shadow`) — raised panels use the former; `InsetPanel` defaults to `surface="sunken"`
(fill + sunken shadow). Use `surface="muted"` or `surface="subtle"` for flat wash panels.

Empty-state wells (`EmptyPanel`, dashed `InsetPanel` gates) standardize on sunken — see
[empty-state-containers.md](./empty-state-containers.md).
| Secondary | `bg-secondary` | Aliases the secondary action fill |
| Primary action | `bg-action-primary` | Solid primary button. Deep rust in light; the same hue, lifted, in dark |
| Secondary action | `bg-action-secondary` | Solid secondary button. Warm gold in light; a slightly deeper gold in dark |
| Lift plane | `bg-surface-lift`, `bg-popover` | Canvas lifted toward white (light) or panel (dark) — overlays, searchable list panels, and field fills |
| Field | `bg-input`, `border-input` | Editable control chrome — aliases the lift plane |

`bg-muted` aliases `bg-surface-muted` for shadcn compatibility — prefer `bg-surface-*` in new code.

`field-surface.variants.ts` wash variants use the same names: `subtle | muted | strong`.

## Border ladder

| Role    | Semantic class       | Meaning                                                            |
| ------- | -------------------- | ------------------------------------------------------------------ |
| Subtle  | `ui-border--subtle`  | Quiet separators and low-emphasis shells                           |
| Default | `ui-border--default` | Normal neutral component structure                                 |
| Strong  | `ui-border--strong`  | Emphasized neutral structure; not a selected/status state override |

The three classes compute against the painting element's current `--surface-current` and
publish `--ui-border-color`. Width, style, edge placement, and radius remain component-owned.
`--border-faint` is retained only for explicitly decorative effects; it is not part of the
component strength vocabulary.

Status borders stay status-specific (`border-destructive-muted`, …). Recipe borders (e.g.
`border-row-selected-border`) may alias `--border-strong` or a brand/status role.

The base `*` rule sets `border-color: var(--border)` as a **structural safety net** only.
Components with semantic border ownership must set an explicit strength class — do not rely
on the fallback as SSOT. Which plane that mix uses is the contrast reference in
[ui-architecture.md](./ui-architecture.md#surface-relative-borders).

## Interaction recipes

Shared recipes (Layer 2 → Tailwind). Tinted washes mix toward inherited `--surface-current`
(not `--background` or canvas wash aliases), not `transparent`:

| CSS role                           | Utility                                | Composition (light/dark)                                                        |
| ---------------------------------- | -------------------------------------- | ------------------------------------------------------------------------------- |
| `--control-hover-bg`               | `bg-control-hover`                     | `color-mix(accent → --surface-current)`                                         |
| `--control-selected-bg`            | `bg-control-selected`                  | `color-mix(accent → --surface-current)`                                         |
| `--ui-surface-selected-bg`         | (card shell only)                      | `--palette-surface-selected` — persistent `ui-card--selected` fill (both tones) |
| `--row-hover-bg`                   | `hover:bg-row-hover`                   | `--surface-subtle` (canvas wash ladder)                                         |
| `--row-selected-bg`                | `bg-row-selected`                      | `--surface-strong` (canvas wash ladder)                                         |
| `--row-selected-border`            | `border-row-selected-border`           | `--border-strong` (surface-relative)                                            |
| `--drop-target-bg`                 | `bg-drop-target`                       | `color-mix(accent → --surface-current)`                                         |
| `--drop-target-overlay-bg`         | `bg-drop-target-overlay`               | Inverted palette alpha scrim for full-surface drop overlays (modal body)        |
| `--drop-target-overlay-fg`         | `text-drop-target-overlay-foreground`  | High-contrast copy on the inverted scrim                                        |
| `--drop-target-overlay-border`     | `border-drop-target-overlay-border`    | Border on the inverted scrim                                                    |
| `--drop-target-overlay-invalid-bg` | `bg-drop-target-overlay-invalid`       | Destructive-tinted inverted scrim for rejected full-surface drops               |
| `--drop-target-border`             | `border-drop-target-border`            | `--primary`                                                                     |
| `--segmented-track-bg`             | `bg-segmented-track`                   | `--surface-strong` (canvas wash ladder)                                         |
| `--interactive-outline-border`     | `border-interactive-outline`           | `color-mix(foreground → --surface-current)` — distinct from `--border-subtle`   |
| `--interactive-outline-hover-bg`   | `hover:bg-interactive-outline-hover`   | `color-mix(primary → --surface-current)` via `@utility`                         |
| `--interactive-outline-active-bg`  | `active:bg-interactive-outline-active` | `color-mix(primary → --surface-current)` via `@utility`                         |
| `--field-control-bg-default`       | inherited default field fill           | `--palette-field-bg`                                                            |
| `--field-control-bg-on-muted`      | fill on `bg-surface-muted` panels      | `--surface-subtle` (one-step lift)                                              |

Add a new recipe only when the state is reused, owned by a shared primitive, or must stay
independently tunable across light/dark. One-offs stay in local CVA using the ladder or status
roles.

## Alpha policy

Public semantic surface tokens resolve to **final usable colors**. Status subtle fills
(`bg-info-subtle`, `bg-destructive-subtle`, …) are authored at ~12–14% and used as-is.

**Never** stack `/NN` on `*-subtle` or `*-muted` status roles (`bg-destructive-subtle/50`).

Solid-control, backdrop, and selective text opacity are allowed only via the exact allowlist in
[`alpha-utility-allowlist.ts`](../src/styles/tokens/alpha-utility-allowlist.ts), enforced by
`alpha-utility-ban.test.ts`.

## Status namespaces

Two parallel vocabularies share names (`info`, `success`, `warning`, `destructive`) but different
jobs:

| Namespace     | CSS examples                                         | Use                                                 |
| ------------- | ---------------------------------------------------- | --------------------------------------------------- |
| Status chrome | `--info-*`, `bg-info-subtle`, `border-warning-muted` | Alerts, callouts, solid badges, field status panels |
| Semantic text | `--semantic-info`, `text-semantic-warning`           | Inline copy (`SemanticText`), soft badge text       |

Do not merge text-tuned values onto solid status hues.

## Field control chrome

- Layer 2: `--field-control-*` matrix in `semantic-*.css`.
- Public utilities: `border-input`, `bg-input`, and state variants in `shared.utilities.css`.
- **Global fill:** `--field-control-bg` → `--palette-surface-lift` everywhere. No
  parent-scoped re-scoping in `shared.utilities.css` under `.bg-card` / `.bg-surface-*`.
- **Rare overrides:** set `--field-control-bg` locally in the component that creates an
  unusual shell context — e.g. `resolveFieldControlSurfaceClasses('default' | 'onMuted')`
  on a region wrapper (`field-control-surface.variants.ts`). Do not add shared.utilities.css parent
  cascade rules under `.bg-surface-*`.
- **Single recipe owner:** [`field-input-chrome.variants.ts`](../src/components/field/anatomy/field-input-chrome.variants.ts).
- Individual controls import that recipe; do not reconstruct field chrome with ad-hoc opacity stacks.

Switch unchecked track uses `--switch-track*` — separate from field border ownership.

## Field container chrome

Schema-driven form fields default to a boxed container shell (`{ variant: 'container' }`):

- Layer 2 token: `--field-container` — lift plane in both themes (`--palette-surface-lift`); recessed wells use `--sunken` / `bg-sunken` instead.
- Public utility: `bg-field-container` in `shared.utilities.css`.
- **Form shells only:** schema-driven field containers rebind `--surface-current` via `establishSurfaceCurrent('field-container')` so borders compute on the container plane. Overlays, menus, sheets, preview rails, and other generic lifted shells use `--surface-lift` / `bg-surface-lift` — not the field-container alias.
- Padding: 16px (`p-4`).
- Fieldset leaves (`ChipsField`, choose-count shells) and schema `kind: 'group'` wrap a
  borderless `<fieldset>` in `FieldChromeShell` so `<legend>` cannot sit on the visible
  container border. Group legends and description text render inside that box.

Opt out with `{ variant: 'none' }` on a top-level leaf, row, slot, or dependent, or
`fieldChrome: { variant: 'none' }` on a group. Nested content under a top-level container
unit is suppressed automatically (including nested groups and nested dependents). Array
item cards keep their own shell model.

**Choice indicators** (radio, checkbox, RadioCard decorative control) use
`var(--choice-control-border)` in `choice-control.css`, composed toward `--surface-current` — not
`border-input`. There is no `border-choice-control` utility (removed as unused); semantic
`--choice-control-border` / `--color-choice-control-border` remain. Checkbox `tone` (`default`, `success`, `warning`, `destructive`) sets
`--choice-indicator-*` from `[data-choice-tone]` in `choice-control.css`. Outlined `CheckboxOption`
paints every tone through the same roles: `--boolean-bg`, `--boolean-hover-bg`,
`--boolean-checked-bg`, and the matching border roles. The neutral checked fill is
`--interactive-outline-active-bg`; the checkmark stays `--primary`. Labels stay
`--foreground`. Focus paints `--ui-focus-ring-standalone` on the container and leaves the
state background in place.

## Visual acceptance checklist

Review in Storybook (both modes) without pixel-matching:

- Page → panel → field
- Page → subtle wash → field
- Muted panel → field with `--field-control-bg-on-muted` wrapper
- Panel → read-only field
- Panel → disabled field (disabled quieter than readonly and default)
- Muted text on page and on panel (with `--surface-current` rebind on establishing shells)
- Placeholder on field
- Default / subtle / strong border on page and on panel
- Control-hover / row-hover on page and on panel (opaque mix holds up)
- Interactive strong card shell vs filled strong destination row link (shared `surface-interaction.css` — [destination-list.md](./destination-list.md#shared-surface-interaction))
- Outline button hover/active on page and on card
- Choice-control ring on page and on card

## Shared tone enum

`neutral | info | success | warning | destructive` across `SemanticText`, `Badge`, `Chip`,
field group accents, and app status call sites. See [pill-badge-chip.md](./pill-badge-chip.md) and
[semantic-text.md](./semantic-text.md).

## Enforcement

Token tests in `packages/ui/src/styles/tokens/`:

- Palette name parity (light ↔ dark)
- Semantic role parity + Layer 2 composition rule
- Neutral foundation absence checks (`neutral-foundation-absence.test.ts`)
- Field-control role completeness
- Contrast smoke checks on key pairs
- Alpha utility ban (`alpha-utility-ban.test.ts`)
- Semantic control CSS completeness (`semantic-control-css-completeness.test.ts`)
- Migrated control variant geometry ban (`semantic-control-variants-geometry-ban.test.ts`)

`field-input-chrome.variants.test.ts` guards approved utility tokens for field shells.

## Icon glyph & control action ladders

Two independent SSOT axes in `@rpg/ui` — compose separately or use named pairings.

### Glyph scale (general UI)

Module: [`icon.types.ts`](../src/components/icon/icon.types.ts), [`icon.css`](../src/components/icon/icon.css). Full guide: [icon-registry.md](./icon-registry.md).

| Step | px  | `Icon` `size` | Role                                                 |
| ---- | --- | ------------- | ---------------------------------------------------- |
| xs   | 10  | `xs`          | Tertiary/decorative — badge/chip sm leading          |
| sm   | 12  | `sm`          | Dense inline — semantic text, filter reset           |
| md   | 14  | `md`          | Breadcrumbs, labeled default button icons            |
| lg   | 16  | `lg`          | Menus, labeled large button icons                    |
| xl   | 20  | `xl`          | Icon-only default buttons, notification bell         |
| 2xl  | 24  | `2xl`         | Icon-only large buttons, spinner `lg`, media compact |
| 3xl  | 32  | `3xl`         | Large empty-state and media hero fallbacks           |

Token source: `--icon-glyph-*` in `tokens/tailwind-theme.css`. Only `.ui-icon` sets `width`, `height`, and `stroke-width` on glyphs.

### Hit-target scale (control chrome)

Migrated **Button**, **field**, **choice**, **field-group**, **floating-label**, and **compact**
controls own height, padding, gap, and in-control type in co-located semantic CSS
(`button.css`, `field-control.css`, `field-group.css`, `choice-control.css`,
`floating-label-field.css`, `compact-control.css`). CVA modules emit `ui-*` modifiers only —
ratcheted by `semantic-control-variants-geometry-ban.test.ts` (no raw `h-*`, `px-*`,
`text-xs|sm|md|base`, or `[&_svg]:size-*` in migrated `*.variants.ts`).

Layer 2 utilities remain for **non-migrated** dense chrome and legacy Tailwind compositions:

| Step    | px  | Utility                                 | Role                                    |
| ------- | --- | --------------------------------------- | --------------------------------------- |
| xs      | 24  | `ui-button--xs` / `h-control-action-xs` | Button micro tier (11px `text-fine-sm`) |
| compact | 24  | `size-control-action-compact`           | Residual compact squares                |
| default | 36  | `size-control-action-default`           | Residual default icon targets           |
| lg      | 40  | `size-control-action-lg`                | Residual large icon targets             |

Labeled Button `size="xs"` uses `--text-fine-sm` / `--text-fine-sm--line-height` (11px / 14px) on
`ui-button--xs`. `text-control-action-xs` (10px) remains for residual Tailwind dense chrome only.

**Not on semantic CSS yet:** `segmented-control` default segments, spinner sizing. Field control
bands use `.ui-field-control-band` in `field-control-band.css` (heights from `--control-height-*`).
Bordered `NumberStepper` row height, button box, and value type scale live in `number-stepper.css`
(value-slot numeric appearance uses `ui-field-control--numeric`; `NumberInput` steppers use
`ui-number-input__*` with shared column width on `.ui-number-input__steppers` and `--lg` override).
Tabs `line` / `pill` appearances live in `tabs.css`; pill trigger geometry no longer uses
`ui-compact-control--tabs-pill`.

### Icon–label gap (labeled controls)

Gap tiers for labeled buttons map to compact-control modifiers
(`ui-compact-control--gap-xs|sm|md`) via `resolveControlActionGapClass()` in
[`compact-control.styles.ts`](../src/components/compact-control/compact-control.styles.ts).

| Metrics tier | Modifier                     | px  |
| ------------ | ---------------------------- | --- |
| xs (dense)   | `ui-compact-control--gap-xs` | 4   |
| sm           | `ui-compact-control--gap-sm` | 6   |
| md           | `ui-compact-control--gap-md` | 8   |

Labeled `Button` gap follows `resolveControlActionMetricsTier()` in
[`control-action.variants.ts`](../src/components/control-action/control-action.variants.ts). Glyph size is a
separate ladder in `button.css`. Do not set raw `gap-*` on migrated buttons.

Compact icon pairing (24px hit + 14px md glyph) lives in `compact-control.css` and is
regression-tested in `control-action.variants.test.ts` and `icon-ghost-control.variants.test.ts`.

### Inline icons

Inline icons use `size="inline"` and read `--icon-inline` from the nearest typography owner. `SemanticText` publishes that step from `.ui-semantic-text` (and a `text-sm` override) onto `ui-semantic-text__icon`.

| Owner                                            | Glyph |
| ------------------------------------------------ | ----- |
| `body` (default)                                 | md    |
| `.text-xs`, `.text-sm`                           | sm    |
| `.text-md`, `.text-base`                         | md    |
| `ui-rich-text`, `.ui-rich-text.ui-rich-text--md` | md    |
| `.ui-rich-text.ui-rich-text--sm`                 | sm    |

`text-lg` and larger, heading utilities, and eyebrow type are not inline-icon owners. An inline icon inside them inherits the nearest ancestor that is an owner, often `body`. Badge and chip leading icons use `size="owner"` with `badge.css` and `chip.css`. `layout="counter"` composes with the badge size modifier on the same host for `--icon-size`; counter alert icons (`ValidationIssueCountBadge`, `ArrayItemIssueButton`, create-modal issue badges) use `size="owner"`, not `inline` or fixed glyph steps.

**Chip type scale** (`--text-chip-sm|md|lg` on `.ui-chip` in `chip.css`) maps Chip `sm`/`md`/`lg` to `text-fine-sm` / `text-fine-md` / `text-md`. Badge sizes use `--text-fine-xs`, `--text-xs`, and `--text-sm` on `ui-badge--*` modifiers.

`Button`, `ButtonLink`, and `ActionButton` glyphs use `size="owner"`. `size` selects the ladder; `button.css` publishes `--icon-size` on the host. Labeled `xs` / `sm` / `md` / `lg` use `--icon-glyph-sm` / `md` / `md` / `lg` (12 / 14 / 14 / 16px). Icon-only `icon-xs` / `icon-sm` / `icon-md` / `icon-lg` use `--icon-glyph-md` / `lg` / `xl` / `2xl` (14 / 16 / 20 / 24px). `text` and `attached` appearances compose with the same labeled scale. `children` does not select the glyph.

Storybook: **Components → Icon** and **Control action**.

Enforcement: `icon-glyph-sizing-ban.test.ts` (UI, dashboard, bench), ESLint `rpg-icons/*`, and the Storybook geometry census.

### StatusIcon exceptions

Module: [`status-icon.css`](../src/components/status/status-icon.css) + [`status-icon.variants.ts`](../src/components/status/status-icon.variants.ts)

Disc tone and diameter use `ui-status-icon--{ready|needs-attention|incomplete|off|none|not-configured}` and `ui-status-icon--{sm|md|lg}` (12 / 16 / 20px discs — not icon-glyph `sm`/`md`).

Neutral disc fills use `--status-icon-idle-bg` and `--status-icon-incomplete-bg` in
`status-icon.css` tone modifiers — not removed `bg-status-icon-*` / `text-status-icon-*`
utilities or `--color-status-icon-*` theme keys (those were unused duplicates). Grey-disc
glyphs use `ui-status-icon__glyph--neutral`.

The off-slash glyph is **not** on the 10/12/14/16 icon-glyph ladder. It uses
`size-status-icon-slash-sm` (6px) and `size-status-icon-slash-md` (8px) with a heavier
Lucide `strokeWidth` than other variants. Pair slash utilities with StatusIcon disc size:
`sm` and `md` discs → `size-status-icon-slash-sm`; `lg` disc → `size-status-icon-slash-md`.
Other glyphs use `size-icon-glyph-xs` or `size-icon-glyph-sm` on the svg.
