# Semantic control CSS

Technical conventions for semantic classes. Repo-wide policy: [AGENTS.md](../../../AGENTS.md#styling-conventions).
Composition rules and the ownership registry live in [ui-architecture.md](./ui-architecture.md).
Inventory and wave status live in [semantic-css-migration.md](./semantic-css-migration.md).

Interactive controls and buttons emit BEM-style classes (`ui-button ui-button--outline ui-button--sm`) instead of long Tailwind utility lists in CVA output. CVA remains the public API; only the emitted class strings change. Dashboard-owned shared compositions use the `dash-` prefix with the same shape.

## Naming

Use BEM `--modifier` syntax wherever a class modifies an accompanying base class, regardless of prefix (`ui-button ui-button--sm`, `text-style-score text-style-score--md`). Self-contained utilities keep descriptive hyphenated names (`heading-style-section`, `text-style-caption`). The `ui-*` prefix denotes component ownership, not exclusive ownership of BEM conventions. Dashboard-owned shared compositions use the `dash-` prefix with the same shape.

| Pattern  | Example                                 |
| -------- | --------------------------------------- |
| Block    | `ui-button`, `text-style-score`         |
| Modifier | `ui-button--sm`, `text-style-score--md` |
| Element  | `ui-floating-label-field__label`        |

## JSX and TypeScript

- Apply block, element, and modifier strings on the node that owns them. Modifiers are conditional; anatomy classes are not exported as one-off aliases.
- `ClassReference` and completeness specs may repeat selectors; do not import them to build `className`.
- Export a semantic class from TypeScript only when it is part of a variant map or twMerge group in the same module. Empty `cva('ui-…')` and replacement `cn()` constants are indirection.
- Element classes stay inside the component that renders the element. Cross-owner use requires a documented contract (see [ui-architecture.md](./ui-architecture.md)).

## Declaration styles

1. **Size / geometry** — direct declarations in size modifiers (`height`, `padding-inline`, `gap`, `font-size`, …) using shared tokens (`--control-height-*`, `--control-gap-*`, `--field-padding-*`).
2. **Color / interaction** — component-local custom properties (`--ui-button-bg`, `--ui-button-fg`, …) set by appearance modifiers; the block class writes `:hover`, `:active`, `:focus-visible`, `:disabled`, and `[aria-expanded='true']` once.
3. **Composites** — shell sets inherited measurements (`--ui-field-slot-ps`, `--floating-label-control-h`); parts read them. Shell height stays a direct declaration on the size modifier.

## Mutually exclusive modifiers

Within one dimension (size, appearance), every modifier declares the **same** property list. Source order in each `*.css` file is fixed; when two modifiers from the same dimension are present, the later rule wins. Geometry families at `(0,2,0)` (e.g. `.ui-button.ui-button--text`) win over chrome appearances as documented per file.

`cn()` registers twMerge groups (`ui-button-size`, `ui-button-appearance`) so React composition matches DevTools. `text` and `attached` are appearances; labeled and icon tiers share one size scale. Compound rules in `button.css` (`.ui-button--text.ui-button--icon-*`, `.ui-button--attached.ui-button--*`) express family-specific geometry.

**Block chrome (not variant axes).** `.ui-button` declares `font-weight: var(--font-weight-body-emphasis)` and standalone `:focus-visible` (`var(--ui-focus-ring-standalone)`). `buttonVariants()` emits `ui-button`, appearance, and size only — not `font-body-emphasis` or `ui-focus-ring`. Other controls keep those utilities where they have no semantic block yet.

**Text appearance.** `.ui-button--text` owns neutral foreground (`var(--foreground)`), `text-decoration: none`, `text-underline-offset: 4px`, and underline on `:hover` / `:active` when enabled. `resolveButtonChrome` does not compose `text-action-*` utilities. Optional tone modifiers `--tone-accent` and `--tone-danger` set `color` only; neutral text buttons emit no tone class. `text-action-inline` and `text-action-standalone` stay for `Link` and other non-button text actions. `[data-field-recommendation] .ui-button--text` keeps `text-decoration: none` so recommendation actions do not underline on hover.

### Button icon-only geometry

Icon-only `Button` / `ActionButton` sizes (`icon-xs`, `icon-sm`, `icon-md`, `icon-lg`) publish equal `width` and `height` on `ui-button--icon-*` in `button.css`. **Size modifiers own the hit target.** Consumer `className` may use layout utilities (`shrink-0`, alignment, order) but must not override intrinsic `width` or `height` (for example `w-fit`, `w-auto`, `h-auto`, or arbitrary size utilities). Labeled buttons may use `width="fit"` on pickers; `ButtonDropdown` `triggerPresentation="addIcon"` reuses the icon-only square instead of labeled `w-fit` chrome.

## Inspector acceptance

For each migrated primitive, verify in Storybook DevTools:

1. Swap size — one class edit; no leftover geometry from the old size.
2. Swap size — micro actions use `ui-button--xs` (24px); no separate density axis on Button.
3. Swap appearance or field invalid/disabled state; exercise `:hover`, `:active`, `:focus-visible`.
4. Add a second modifier from the same dimension — result is wholly one modifier, never a blend.
5. Untick one declaration in a size block — only that property changes.
6. No Tailwind utility edits required for 1–3.
7. Storybook `ClassReference` + live caption match DevTools; utility side of caption is empty (layout-only utilities documented).

## Choice controls

`ui-choice-control` owns indicator geometry, checked fill, and standalone `:focus-visible` (same `--ui-focus-ring-standalone` token as `.ui-button`). `choiceControlClasses()` emits the block and kind modifiers only; embedded contexts add `ui-focus-ring--embedded` so the block ring is overridden — not a second `ui-focus-ring` on the host. Checkbox `peer` stays for sibling selectors, not chrome.

## Field control width and trigger flow

- **`ui-field-control--width-*`** — exactly one width modifier per control composition (typically `Field.Root`, filter chrome wrapper, or standalone trigger when no outer owner exists). Fractions and intrinsic caps live in `field-control.css`; twMerge group `ui-field-control-width`.
- **`ui-field-control--trigger`** — `cursor: pointer` on the semantic trigger block in `field-control.css`; text inputs keep the text caret. Do not add `cursor-pointer` beside the modifier from CVA.
- **`ui-field-control--trigger-{fill|fit|segment}`** — mutually exclusive horizontal flow on select/combobox triggers only; twMerge group `ui-field-control-trigger-flow`. Width tokens do not belong on the trigger when an ancestor already owns `--width-*`.
- **Grouped segments** — inner controls in a field group emit `ui-field-group__segment-reset` and `ui-field-group__segment--start` / `--end` instead of ad-hoc border/background/focus utility resets. File inputs paint `::file-selector-button` under `.ui-field-control`.
- **Fieldset reset** — `.ui-field-anatomy` (+ size) on an anatomy `<fieldset>` owns the UA reset (`min-width`, `border`, `padding`, `margin`) and the column stack with `--field-region-gap`. Non-anatomy fieldsets (optional disclosure, dialog body, array shell, summary disclosure) emit `ui-field-set` only. `ui-field` roots that are `<div>`s do not gain the fieldset reset. `ui-field-anatomy--legend-out-of-flow` suppresses header→body row-gap when the naming legend is sr-only.
- **Grouped value slot** — `.ui-field-group__value-slot` owns the flex row (`display: flex`, `min-width: 0`, `min-height: 0`, `align-items: center`, `text-align: start`) and stays content-sized (no `width: 100%` — that inflated joined-pair segments and shoved carets outside the shell). Compact text sizing composes `ui-select-value` on the same node; `.ui-field-group__value-slot.ui-select-value` keeps `display: grid` so sizing ghosts overlap (max label width), not flex into a row. Position modifiers (`--start`, `--middle`, `--end`, `--standalone`, `--standalone-slot`, …) pair with the base; `--fill` (`flex: 1 1 0%`) applies only to standalone prose slots that share a full-width trigger with a caret. The span does not repeat `ui-field-group--{size}` — grouped slots inherit `--ui-field-slot-*` from the group shell; standalone triggers scope padding under `.ui-field-control--{size} .ui-field-group__value-slot--standalone` / `--standalone-slot`.
- **In-flow legend** — `.ui-field-legend--in-flow` on a structural `<legend>` owns `display: contents`, `min-width: 0`, and `padding: 0` so label clusters participate in the parent fieldset stack gap. D1 split legends (`sr-only` naming + visible heading box) omit this modifier.
- **`ui-field-control--numeric`** — `tabular-nums`, `appearance: textfield`, and webkit spin-button reset for `type=number` fields and bordered stepper value slots. Standalone number inputs compose the control block, size, digit padding, and `--numeric`; grouped segments add `--numeric` only.
- **Control band** — `.ui-field-control-band` owns the flex row (`width: 100%`, `min-width: 0`). `--single-line` centers items; paired `--xs|--sm|--md|--lg` set `min-height` from `--control-height-compact` / `sm` / `md` / `xl`. `--content-sized` opts out with `min-height: 0`, `height: auto`, and `align-items: start`. Row wrap/gap alignment stays on `fieldRowVariants` utilities.
- **Read-only value** — `.ui-field-read-only` owns the inline row, `user-select: none`, centering, and foreground without control borders or focus rings. `--xs|--sm|--md|--lg` match field-control height and type scale on this block; digit width keeps `fieldDigitWidthVariants`.
- **Summary disclosure divider** — `.ui-field-group-summary__divider` owns the expanded panel top rule (`border-top: 1px solid var(--border)`). Padding (`pt-3`) stays separate on the panel stack.
- **Legacy array item** — `.ui-field-array-item` owns radius, `1px solid var(--border)`, and shared padding for hand-built array rows outside the schema renderer.
- **NumberInput steppers** — `.ui-number-input__steppers` owns the trailing column (absolute inset, default width `calc(var(--spacing) * 5)`, start border, translucent fill, hover/focus-within reveal via the root `group`). Only `--lg` widens the column (`* 7`); `--grouped` squares the end corners. `.ui-number-input__step` owns half-height step buttons with embedded `:focus-visible` (`--ui-focus-ring-embedded`); `--disabled` hides the column.
- **NumberStepper** — `.ui-number-stepper` owns the inline row; `--xs|--sm|--md|--lg` own row height (`lg` stays 40px, not the 44px field-control tier). Row size also drives descendant `.ui-number-stepper__button` box and `--icon-size`, and `.ui-number-stepper__value` type scale (no `__value--*` size classes). `--bordered` adds pill radius, overflow, and transparent fill; grouped perimeter state stays on `ui-number-stepper--bordered` in `field-group.css`. `--locked` owns the sunken fill. `.ui-number-stepper__button` owns default fill/hover/active, cursor, muted color, transition, disabled treatment, and embedded `:focus-visible` (`--ui-focus-ring-embedded`); `--isolated` and `--remove` are the swap axes. Isolated buttons fold the subtle border mix on `--isolated` — not `ui-border--subtle`. `.ui-number-stepper__value` owns side-border mix, center layout, `h-full`, horizontal padding, and `--numeric`. Grouped `NumberInput` digit segments use `ui-field-group__input-segment--digits-*` for trailing reserve (not `pe-*` utilities).
- **Legend disclosure** — `.ui-field-legend-disclosure` owns flex layout, gap, text alignment, hover ink, and standalone `:focus-visible` (`--ui-focus-ring-standalone`). Rhythm (`--rhythm-comfortable` / `--rhythm-compact`) stays a modifier; collapsible content animation stays utilities.
- **Clear affordance** — `.ui-field-clear` owns cursor, muted color, hover foreground, and embedded `:focus-visible`. `--inset` owns absolute trailing placement and center alignment. Grouped clears keep field-group segment and caret classes.
- **Select value slot** — `.ui-select-value` owns the measurement grid (`display: grid`, `align-items: center`) for compact text sizing. `.ui-select-value__ghost` is the invisible nowrap measure cell; `__overlay` is the stacked truncate cell. `--digits-{1…5}` on the value slot set `min-width: calc(N * 1ch)` for numeric triggers. Ghost and overlay inherit type from the trigger `ui-field-control--*` band — no second text-scale class on the ghost. `.ui-select-content__scroll` owns flex centering and vertical padding for portal scroll buttons.
- **Anatomy row** — `.ui-field-row` owns the three-row grid shell, full width, and `grid-template-columns: var(--field-row-cols)`. Column tracks stay an inline custom property (data, not a modifier). `--gap-form`, `--gap-compact`, and `--gap-none` own column gap (1.5rem / 1rem / 0). `.ui-field-row-divider` owns pipe geometry (row span, inline-start rule, comfortable/compact inline margin); tone stays on `--tone-*`. `.ui-field-separator` owns the bottom rule; `--rhythm-comfortable` / `--rhythm-compact` own trailing padding; tone stays on `--tone-*`.
- **Select listbox chrome** — `.ui-select-item` owns the option row grid, padding (inline end reserved for the check), `text-sm`, accent focus wash, and disabled opacity; `__indicator` is the absolute trailing check slot. `ui-select-item-text` (in `select-option-item.css`) stretches custom option rows across the grid cell. `.ui-select-label` owns group label padding and muted xs semibold copy. `.ui-select-separator` owns the 1px rule, vertical margin, and negative inline margin that meets viewport padding. Not `ui-menu-item`.
- **Row participation** — `[data-field-row-participant]` on `Field.Root` sets subgrid participation (`display: grid`, `grid-template-rows: subgrid`, `grid-row: span 3`). Direct-child tracks: `.ui-field__heading` (row 1, `align-self: end`), `[data-field-control-region]` (row 2), `.ui-field__message` (row 3). Region variants emit only `ui-field__heading` / `ui-field__message` — not `in-data-[field-row-participant]:*` utilities.
- **Search bar embedded input** — `.ui-search-bar__embedded-input` owns border, fill, shadow, focus, placeholder, and disabled; size modifiers only adjust geometry — no duplicate utility chrome from variants.
- **Field chrome dividers and rails** — divider strength (`ui-field-group-chrome--divider-strength-*`), accent tops, legend rails, dependent nests, and neutral field rails declare the border-color mix on the semantic modifier; they do not pair with `ui-border--default` or `ui-border--subtle` on the same node. Primary-tone rails keep `var(--primary)` and skip border companions.

Bordered `NumberStepper` perimeter (hover, `:focus-within`, invalid, disabled, readonly) remains on `.ui-number-stepper--bordered` in `field-group.css` — see **NumberStepper** above for row, button, and value-slot ownership. Step buttons do not paint a second grouped perimeter.

## Interactive row and list

`ui-interactive-row` writes hover, data selection, and disabled treatment once. Modifiers only set `--ui-row-*`:

| Dimension | Classes                                                                       | Custom properties                                       |
| --------- | ----------------------------------------------------------------------------- | ------------------------------------------------------- |
| Hover     | `--hover-none`, `--hover`                                                     | `--ui-row-bg-hover` → `--ui-surface-hover-bg`           |
| Emphasis  | `--emphasis-fill`                                                             | persistent `--ui-surface-selected-bg` (not selection)   |
| Selected  | `--selected-none`, `--selected-fill`, `--selected-bordered`, `--fill-surface` | `--ui-row-bg`, `--ui-row-border`                        |
| State     | `--state-default`, `--state-inactive`, `--state-disabled`                     | `--ui-row-border-style`, `--ui-row-state-border`        |
| Data      | `--data-none`, `--data-selected`, `--data-checked`                            | `--ui-row-bg-data-selected`, `--ui-row-bg-data-checked` |

`ui-interactive-list` owns the list surface, `--ui-surface-bg`, adjacent-sibling borders, and shared hover/pressed mixes (with `surface-interaction.css`). The list root folds a fixed subtle border-color mix for row dividers — no `ui-border--subtle` companion on the shell. List roots also emit `ui-list ui-list--{density}` for copy-scale typography; compact/spacious row padding is scoped in `interactive-list.css` under `.ui-list--*`. `__panel` and `__toolbar` own panel and toolbar chrome with default-strength mixes declared in semantic CSS; `__trailing` uses a fixed subtle inline-start rule. `ui-destination-list--panel` and filled destination shells own default perimeter mixes in `destination-list.css` (inset item dividers stay list-owned `::after` rules). `ui-list-group-heading` folds subtle top and bottom border mixes — no border companion on the host. List rows use `--rail` for keyboard highlight only — not action menus. State precedence → [interactive-list-rows.md](./interactive-list-rows.md). `shadow-md` stays a utility on the panel. twMerge groups: `ui-interactive-row-hover`, `ui-interactive-row-selected`, `ui-list-density` (the density group also drops `px`/`py`/`p`).

## Native table and `ui-table-compact`

`ui-table` / `ui-table-wrap` and section classes (`ui-table__header`, `__body`, `__footer`) own scroll shell and section borders. `TableRow`, `TableHead`, and `TableCell` default to **structure-only** DOM (`paint="none"`); `paint="default"` opts into `ui-table__row` / `ui-table__head` / `ui-table__cell` for generic read-only tables. Progression grids (`EditableGrid`, dashboard `TableGrid`) pass `paint="none"` and one `ui-table-compact__*` class per cell role — sticky 70px head/cell, `__col-head`, `__cell`, `__head-band`, inner `__col-head-inner`. Table-builder values grids reuse `__sticky-pin` / `__sticky-pin-head` for hairline sticky chrome **without** 70px width (level track stays `5.5rem`). **Read-only compact chrome:** `ui-table-compact__frame` on the scroll host (`ui-table-wrap` or an embedded preview wrap) owns outer border, radius, and horizontal overflow; `ui-table-compact--read-only` on the `<table>` owns body row dividers under `.ui-table__body` without reintroducing `ui-table__row`. Editable-grid omits the read-only host modifier. ClassReference specs → `TABLE_COMPACT_CLASS_SPECS` / `table-compact.styles.ts`.

## DataTable bands

`ui-data-table__table-wrap`, `__filter-region`, `__utility-actions`, `__header-row`, `__select`, and `__actions` own the default border-color mix in `data-table.css` — band variants do not pair `ui-border--default` on those nodes. `ui-data-table__table-wrap` also publishes `--ui-surface-bg` for W1 hover/pressed mixes on body rows. The **header band** (`__header-row`, `__head`) is not an interactive row — it stays `--surface-strong` on rest, hover, and focus.

Body rows (`__row`) compose `ui-interactive-row` once and may still emit `ui-border--subtle` where row border strength varies with interactive-row state. They drive a single inherited `--ui-data-table-row-bg` (transparent rest; `--ui-surface-hover-bg` / `--ui-surface-pressed-bg` / `--ui-surface-selected-bg` for interaction; `__row--unavailable` wins with `--warning-faint` over every combination). Sticky `__actions` body cells read `--ui-data-table-row-bg` from the row; header `__actions` stays `--surface-strong`.

`__cell--unavailable-rail` is conditional status on the name cell only (inset accent). `__sort-icon--idle` appears on `__head:hover` and `__head:focus-within`. Empty tables use `__empty-row` (structural) + `__empty` (cell chrome). ClassReference specs → `DATA_TABLE_CLASS_SPECS` / `data-table.stories.tsx`.

## Card, inset panel, and empty panel

`ui-card` owns radius, border width/style, default `border-color` (via `--ui-border-color` on `--surface-current`), fill, shadow, rest/hover transition, and `--surface-current` — no shell padding and no `ui-border--default` companion from `cardSurfaceVariants()`. Tone modifiers (`--transparent`, `--quiet`, `--subtle`, `--strong`) override fill and may override border color; `--selected` requires a tone. `ui-card--elevation-subtle` is shadow depth, not surface tone. Static cards omit `ui-card--interactive`; navigable shells emit `ui-card--interactive` and paint standalone focus on `.ui-card--interactive:focus-visible` (not `ui-focus-ring` on the link). `--compact`, `--comfortable`, and `--spacious` publish shared baseline inset (`--ui-card-inset-block`, `--ui-card-inset-inline`) and generic header copy sizes (`--ui-card-title-size`, `--ui-card-description-size`, plus weight/line-height vars); tone does not change density. Generic header title/description use `ui-card__title` / `ui-card__description` (no stacked font-size utilities). Region parts `__header`, `__content`, and `__footer` are **descendants** of `.ui-card`; each consumes inset vars on its own box, with `:has()` rules so adjacent regions do not double-count vertical inset. `ContentCard` / entity / radio families use their own typography CVAs — only inset steps overlap, and `spacious` is generic-`Card`-only at the type boundary. Declarative `Card` renders regions from `header` / `children` / `footer` props; compound exports use the same region classes. `cardSurfaceVariants()` is the styling primitive for custom DOM. Nest tone modifiers with the full class after `&` (`&.ui-card--quiet`). The short form `&--quiet` is rewritten into an invalid selector by the CSS optimizer.

`ui-radio-card` splits shell density (`--comfortable`, `--compact`; both set shell `gap`), row density (`--row-comfortable`, `--row-compact` via `copy-scale.css`), layout (`--media`, `--row`), and elements `__body`, `__details`, `__embedded`, `__footer`, `__indicator`, `__icon-control--{comfortable|compact}`, and `__leading-title-line--{comfortable|compact|title-end}` from the shared card resolver. Embedded option anatomy uses `ui-option-card__embedded--in-flow` and `ui-option-card__embedded--panel`.

`ui-selection-target` exposes `__control` (stretched hit area) and `__raised` (trailing controls above the hit area).

`dash-entity-card` (dashboard `index.css`) elements `__content`, `__details`, and `__body` consume the shared card inset vars; asymmetric rails come from `dash-entity-surface` edge tokens. On entity card articles, `dash-entity-card` plus `ui-card--{compact|comfortable|spacious}` publish the same density and default edge/leading tokens as `dash-entity-surface--*` on non-card rows (`detail-entity-row`, etc.). `entityCardFrameClassName()` emits `dash-entity-card` only at rest, plus `dash-entity-surface--start-utility`, `--end-utility`, `--leading-1`, or `--leading-2` when those axes are not the default — not `dash-entity-surface`, `--start-default`, `--end-default`, or `--leading-0`. Entity frames compose `cardSurfaceVariants({ tone: quiet, density, … })`. Option-card bodies (`ui-radio-card__body`, `ui-selection-option-card__body`) consume the same vars. In-flow embedded slots (`ui-option-card__embedded--in-flow`) indent by the card control size plus the anatomy column gap; panel slots break out to the card edge. Card tone rest is fixed: `transparent` → transparent fill, `quiet` → `--surface-lift`, `subtle` → `--surface-subtle`, `strong` → `--surface-strong`. Interactive hover/pressed mix from immutable `--ui-surface-bg` via shared `surface-interaction.css` (also used by filled strong `DestinationList`); persistent selection uses `--ui-surface-selected-bg` (same for every tone). Row consumption for destination lists → [destination-list.md](./destination-list.md#shared-surface-interaction). See `CARD_CLASS_SPECS` / `card.css` and dashboard `DASH_ENTITY_SURFACE_CLASS_SPECS`.

`ui-row-anatomy` owns row tracks and `__cell--{slot}` / `__cell--{column}` placement. `dash-entity-anatomy` and `dash-entity-leading` (dashboard) own entity column gaps and leading-rail columns. `ui-collapsible-list-item--entity-card` resets CLI chrome for disclosure EntityCard / catalog rows. `ui-identity-row__*` size modifiers own identity type scale (`__title`, `__classification`, `__supporting`). `ui-identity-frame` owns clip geometry (`--xs|sm|md|inline`), shape (`--shape-box|circle`), and image fit (`__image--cover|contain`); fallback icon scale stays on `__fallback` size modifiers.

`ui-panel` owns radius (`--radius-md`), border width and style, fill, and root padding. `panelVariants()` emits `ui-panel`, tone, density, and bleed only — not `ui-border--*` companions. Tone modifiers own fill, `--surface-current` where applicable, and the border-color mix in `panel.css`: `transparent` keeps transparent fill (no `--surface-current`) and `--mix-border-subtle`; filled tones `quiet`, `subtle`, `strong`, and `faint` set their plane and publish `--mix-border-default` on that plane. `--compact`, `--comfortable`, and `--spacious` publish the shared `--ui-surface-inset-*` ladder from `copy-scale.css`; `.ui-panel` consumes it as `padding-block` and `padding-inline`. `--bleed` zeroes that padding; use `ui-panel-section-inset` (`panelSectionInsetClasses`) on direct children that need the host density inset. There is no overflow on the shell and no header, content, or footer region. Children are direct descendants.

`ui-inset-panel--{sm,md,lg}` owns radius and padding. Border style and alignment are separate modifiers. Surface wash still comes from the visual-vocabulary resolver.

`ui-empty-panel` owns the compact sunken well (radius, padding, italic muted type, sunken shadow) and the default border-color mix on `--sunken` — not a `ui-border--default` companion on the host.

## Pill, Badge, and Chip

`ui-pill` is the shared pill: inline-flex, gap, radius, 1px border, and `--ui-pill-bg`, `--ui-pill-fg`, `--ui-pill-border`. It resets those variables on every pill. `ui-badge--{sm,md,lg}` owns Badge height, type, and `--icon-size` for owner glyphs (`sm` 22px/`--icon-glyph-xs`, `md` 26px/`--icon-glyph-sm`, `lg` 32px/`--icon-glyph-md`). `ui-badge--{outline|soft|strong}-{tone}` assigns the pill variables; `badgeSurfaceClasses()` returns the appearance modifier only. Neutral appearances (`ui-badge--{outline|soft|strong}-neutral`) publish the default border-color mix on `--surface-current` in `badge.css` — not `ui-border--default` on the host. `ui-badge--subdued` mutes copy. `ui-badge--counter` is Badge numeric layout only; counter icons use `Icon size="owner"`. `ui-chip--{xs,sm,md,lg}` owns Chip height and type. `ui-chip--selected` and `ui-chip--interactive` own selection; interactive focus is `.ui-chip--interactive:focus-visible` via `var(--ui-focus-ring-standalone)` — not `ui-focus-ring` on the host. `ui-chip--removable` is the neutral-soft removable fill and owns its default border-color mix; `ui-chip--removable-*` adjusts trailing padding. Chip dismiss is `ui-chip__remove` plus `ui-chip__remove--{xs,sm,md,lg}` (hit target and `--icon-size`, independent of CompactControl); remove focus is `__remove:focus-visible` with the same standalone ring. `ArrayItemIssueButton` is `Badge asChild` on a `button`. twMerge groups: `ui-badge-size`, `ui-badge-appearance`, `ui-chip-size`, `ui-chip-remove-size`.

Overlay notification counts use `ui-notification-unread-badge` (not pill geometry).

## Alert

`alertVariants()` emits `ui-alert`, variant, and density only — not `ui-border--default` on the default variant. `ui-alert--{default|info|success|warning|destructive}` owns fill, border, and foreground; `ui-alert--default` folds the default border-color mix on `--surface-muted`. Status variants keep semantic muted borders directly. `ui-alert--{compact|comfortable|spacious}` owns gap, padding, and copy-scale title/supporting sizes (`copy-scale.css`). `ui-alert__title` with `ui-copy-title` applies title type from those tokens; `ui-alert__description` with `ui-copy-supporting` owns the supporting copy.

## MetadataList

`ui-metadata-list` is an aligned read-only definition list (`__label`, `__value` are direct `dt`/`dd` children). `ui-metadata-list--{default|sm|xs}` owns font size, line height, and default row gap. `ui-metadata-list--row-gap-md` relaxes row spacing for comfortable-density stacks. `ui-metadata-list--gap-{md|sm}` owns column gap (1.5rem / 0.75rem). `ui-metadata-list--track-content` sizes the value column to its text. `ui-metadata-list--track-fill` uses `fit-content(50%)` for the label and `minmax(0, 1fr)` for the value, so a long label wraps at half the list instead of squeezing the value. `ui-metadata-list--emphasis-{label|value}` owns label and value color and weight through `--ui-metadata-list-*` custom properties. `ui-metadata-list--ruled` plus `ui-border--subtle` owns the bottom rule. Defaults stay ruled, label emphasis, content track, gap `md`, size `default`.

## Tabs

`ui-tabs__list--line` and `ui-tabs__trigger--line` own the horizontal rule and primary active indicator; the line list still emits `ui-border--default` for the list bottom edge (focus migration did not fold that border). `ui-tabs__list--pill` and `ui-tabs__trigger--pill` own the segmented track and raised active segment. `ui-tabs__trigger` owns cursor and disabled treatment for `variant="none"` compositions; focus lives on `.ui-tabs__trigger:focus-visible` and `.ui-tabs__content:focus-visible` via `var(--ui-focus-ring-standalone)` — not `ui-focus-ring` on the host. `ui-tabs__content` owns panel spacing below the list. Domain tile grids (for example spell level tabs) keep layout and tile chrome outside shared appearances.

## StatusIcon

`ui-status-icon` owns the disc. `ui-status-icon--{sm|md|lg}` are disc diameters (12 / 16 / 20px). Tone modifiers set fill and foreground. `ui-status-icon__glyph` carries neutral glyph color and needs-attention ring suppression; ladder or slash size utilities stay on the svg.

## Wizard

`ui-wizard__bubble`, `ui-wizard__label`, and `ui-wizard__connector` own shared geometry and transitions. Step labels pair `ui-wizard__label` with `text-style-label`; state modifiers (`--idle`, `--active`, `--complete`) change color only. Idle bubble and connector use `ui-border--default` for neutral structure; active and complete use primary.

## FieldGroup section chrome

`ui-field-rail` owns the offset group stack rail. `ui-field-dependent-nest` owns the dependent nest shell, rhythm inset (`--compact` / `--comfortable`), host fill (`--host-field-container` / `--host-array-item`), alignment modifiers, and the flush inline-start 1px `::before` rail. Neutral tone modifiers on rails, dividers, accent tops, and legend rails publish the border-color mix on the semantic class (border width stays 0 on rails). Primary group rails set `::before` to `var(--primary)`. The offset field rail uses inline-start gutter `calc(var(--spacing) * 2)`. Rail `tone` is `neutral | primary` (color), not border strength.

`ui-field-group-chrome--rail-{compact|comfortable}` owns field-stack `padding-inline-start` beside a group rail. `ui-field-group-chrome--divider-{top|bottom}` owns fieldset separators (each modifier resets both edge widths and both paddings). Divider `strength` is `default | subtle` via `ui-field-group-chrome--divider-strength-*` (color mix on the modifier, not `ui-border--*` on the host). `ui-field-group-chrome--accent-top` owns a 2px fieldset top border; neutral top edges use `ui-field-group-chrome--accent-top-tone-neutral`. Legend emphasis uses `ui-field-group-chrome__legend-rail` with `__legend-rail--tone-neutral` (or primary/status) — no border companion on the host. Accent `tone` is `neutral | primary |` status hues. Panel, outline, and callout group chrome still delegate to shared `resolveChromeClasses` — not these blocks.

## FilterBar and catalog filter chrome

`ui-filter-bar--{horizontal|vertical}` owns bar orientation. `ui-filter-bar__control--*` owns control width bands. `ui-filter-bar__group--inline` and `ui-filter-bar__group--stacked-*` own field-group layout. `ui-filter-advanced-panel` and `__header` / `__inner` / `__footer` density modifiers own the advanced panel shell (`overflow: hidden`, `ui-border--default` perimeter, `ui-border--subtle` footer divider). `ui-catalog-filter-controls` is the catalog filter row (0.5rem gap); combobox panel toolbars reuse it with `w-full` and `ui-combobox-filter-toolbar__item` for equal-width columns.

## CatalogToolbar

`ui-catalog-toolbar` and `__tab-row` / `__utility` / `__utility-content` / `__view-controls` / `__actions` own picker toolbar layout. `__utility` is an inline-size container. Tab-row divider uses `ui-border--subtle`.

## Avatar

`ui-avatar` owns the circle, muted fill, and initials color. `ui-avatar--{sm|md|lg}` own width, height, font-size, and line-height (28 / 36 / 44px). `__image` fills the circle. A detail-row leading frame may pass `size-full rounded-none`; that utility override stays, and no second fit API is added.

## Toast

`ui-toast` owns radius, padding, gap, `shadow-lg`, foreground, the quiet fill (`--surface-lift`, with `--surface-current` rebound to that plane), and the default border-color mix on that plane — not a `ui-border--default` companion from variants. `ui-toast--{success|warning|destructive}` override `border-color` only (`--success-muted`, `--warning-muted`, `--destructive-muted`). `__close` owns cursor, opacity, and hover; focus is `ui-focus-ring ui-focus-ring--embedded`. `ui-toast-viewport` and `ui-toast-viewport--modal` own placement. Radix swipe and enter/exit stay utilities (`toastMotionClasses`), same exception as popover motion.

## Dialog panel

`ui-dialog-panel` owns the default border-color mix (`--ui-border-color` on `--surface-current`). `dialogPanelFill()` and geometry modifiers (`--frame`, side sheets) set fill and edge widths/radius only — not `ui-border--default` or `borderStrength()` on the panel. Width, placement, and Radix motion stay modality-owned utilities on the host.

## Attention frame

`ui-attention-frame` owns radius, a transparent border, and the color transition. `ui-attention-frame--active` is applied from the component when `active` is true. It owns the primary border, selected fill, rest ring, and `animation: var(--animate-attention-ring)` when motion is allowed. Keyframes stay in `misc.utilities.css` (imported from `globals.css`). There is no variants file. Padding stays on the caller.

## Semantic text

`ui-semantic-text` is inline status copy, not a Text role. The block owns xs type and `--icon-inline`. `--{neutral|info|success|warning|destructive}` set `color` only. Neutral uses the muted foreground mix. `--emphasis-{low|medium|high}` set `font-weight` only. `info` plus `emphasis-low` sets `--semantic-info-muted` and is not its own tone. `--with-icon` is a conditional class for alignment and gap. `__icon > svg` reads `--icon-inline`. A `text-sm` utility on the element overrides font size and the icon variable. `shrink-0` on a preview-rail status line stays local layout.

## Field copy blocks (Phase E+)

Field anatomy copy uses **one `ui-field-*` block per role**. Presentation **size** is not repeated as typography modifiers on each node — the nearest presentation host publishes `--field-present-*` custom properties (see `field-presentation.css`).

| Layer                                                       | Owns                                                                                            | Does not own                                           |
| ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| `ui-field-label`                                            | Label-row layout, placement modifiers, full label typography via `var(--field-present-label-*)` | Per-node `text-style-field-*` stacks; control geometry |
| `ui-field-hint`                                             | Hint type, color, icon layout (`--with-icon`)                                                   | Size class names on the hint node                      |
| `ui-field-summary`                                          | Summary / inherited line tone on `__leading` / `__value`                                        | Raw `text-muted-foreground` on spans                   |
| `ui-field-error`, `ui-field-legend`, `ui-field-description` | Role-owned presentation                                                                         | Duplicate `text-style-field-*` on the same node        |
| Presentation host (`data-field-presentation-size`)          | Full `--field-present-*` map per `FieldSizeToken`                                               | Descendant size modifiers                              |

**DX (label).** Pass `size` on `Field.Root` (or set `data-field-presentation-size` on a detached host). Layout + typography resolve from the block + inherited vars:

```tsx
<Field.Root size="md" name="dc">
  <Field.Label>DC ability</Field.Label>
</Field.Root>
// DOM: <label class="ui-field-label">…</label> under root data-field-presentation-size="md"
```

Detached copy-only titles: `fieldLabelVariants({ copy: true })` → `ui-field-label ui-field-label--copy` plus optional `data-field-presentation-size` on the same element. Placement uses `fieldLabelVariants({ placement })` only — not hand-built flex/gap stacks.

`fieldHintPresentationVariants` emits `ui-field-hint` (+ `--with-icon` when needed). Structural enforcement: `field-typography-variants-output.test.ts`, `field-label-contract.test.tsx` (`presentation size inheritance`).

Detail tables → [typography.md](./typography.md#field-copy-presentation-size-md--lg). Form wiring → [forms.md](./forms.md#typography-ownership).

## Text roles

`text-style-*` utilities are the Text role ladder and the field label, legend, hint, and error maps. Self-contained roles are one `@utility` each, same as `heading-style-*`. A role with a shared contract and modifiers uses BEM: `text-style-score` plus `text-style-score--{sm|md|lg}`, and `text-style-score--muted` for color; `text-style-option` plus `text-style-option--{sm|md}` for checkbox and radio group rows; field label, hint, and supporting use the same base + `--size` pattern (see above). Size-setting roles share the `text-style` twMerge group and conflict with font size, weight, and leading. Color-only roles (`text-style-body`, `text-style-muted`, the status tones, and `text-style-score--muted`) share `text-style-color`, which conflicts with text color only. Score, option, and field-role size modifiers are their own groups so they compose with the base and replace one another. SemanticText is not a Text role: it owns emphasis weight, the icon slot, and the `--semantic-*` readability palette.

## Popover content

`ui-popover-content` owns radius, 1px perimeter, and the default border-color mix on `--surface-current`; tone modifiers (`--menu`, `--select`, `--popover`, `--tooltip`, `--filter`) set fill, padding, and `--surface-current` only — variants do not emit `ui-border--default` on the host. Menu tone publishes `--surface-lift` (not the form `--field-container` alias). Select tone matches menu min-width and lift fill but keeps `padding: 0` on the shell so viewport `p-1` and scroll buttons stay flush. `ui-menu-item` owns action menu row chrome: optional icon, label, optional description (`__text`, `__label`, `__description`), `data-highlighted` / focus wash, and submenu `data-state="open"` accent. Not `InteractiveList` — see [interactive-list-rows.md](./interactive-list-rows.md). Radix motion stays utilities (`popoverContentMotionClasses`, `tooltipContentMotionClasses`). Panel elevation stays `shadow-md` / `shadow-lg`.

## Preview rail root

`.ui-preview-rail` owns the column host and bounded fill (`display: flex`, `flex-direction: column`, `width: 100%`, `min-width: 0`, `min-height: 0`, `flex: 1`, `overflow: hidden`). Fill is the rail contract, not a modifier. Card chrome composes `Panel`; ink is `.ui-panel.ui-preview-rail { color: var(--card-foreground) }` — not a `--card` rail modifier. Plain chrome is a bare aside. Band separators and section inset stay separate axes.

**Band borders.** `__header`, `__identity`, `__footer`, `__accordion`, `__accordion-item`, and `__section-body` fold the subtle `--ui-border-color` mix on the painting element (same formula as `ui-border--subtle`) — not `ui-border--subtle` companions on those nodes. `__facts-rule` owns the identity metadata top rule with the same mix. Accordion trigger and static section-label utility stacks and section inset (`px-4`) stay separate axes.

## When CVA vs CSS

- **CVA** — prop mapping, compound logic (Button size lookup), and non-visual layout utilities where documented.
- **CSS** — all repeatable size, appearance, and state presentation.

Storybook helpers live in `src/stories/semantic-classes/` (`ClassReferenceTable`, `SemanticClassCaption`, `semanticClassArgTypes`).
