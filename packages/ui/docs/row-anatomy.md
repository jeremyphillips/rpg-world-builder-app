# Row anatomy

`RowAnatomy` is the shared **row-track** contract for identity rows: one grid owns vertical
alignment, every slot is a cell placed on a named track, and no consumer self-aligns or
offsets a cell to "fix" alignment.

Source: `packages/ui/src/components/row-anatomy/`. Live catalog of every surface:
dashboard Storybook **Recipes / Cards and Rows** (`apps/dashboard/src/stories/card-recipes/`).
Entity-family usage: start with [card-guide](../../../apps/dashboard/docs/card-guide.md); entity rules in [entity-surfaces.md](../../../apps/dashboard/docs/entity-surfaces.md).

## Ownership invariant

| Concern                               | Owner                                                                        |
| ------------------------------------- | ---------------------------------------------------------------------------- |
| Row tracks (vertical)                 | `rowAnatomyTracksVariants`                                                   |
| Cell row placement and self-alignment | `rowAnatomyCellClasses` (sole resolver)                                      |
| Gap between related stacked copy rows | `--ui-anatomy-row-gap` (`copy-scale.css`)                                    |
| Leading thumbnail dimensions          | `--ui-anatomy-leading-size` + `.ui-anatomy-leading-media` (`copy-scale.css`) |
| Columns, column gaps                  | Host (e.g. `entityAnatomyColumnsVariants`)                                   |
| Padding / surface inset               | Host surface (e.g. `EntityCardFrame`)                                        |
| Inner content layout                  | Cell children (flex rows inside a cell)                                      |

The track variant emits **rows only** — never columns, horizontal gaps, padding, or inset.
Hosts compose it with their own column template. Vertical rhythm between band, meta, and
status uses `--ui-anatomy-row-gap` on flex stacks (`IdentityRow`, Card header, Alert copy)
and as `margin-block-start` on row-anatomy meta/status cells — not `row-gap` on the grid
(empty tracks would create phantom spacing).

## Anatomy row gap

Density-aware spacing between related stacked rows (title, supporting, status). Surfaces own
region separation (`--ui-surface-region-gap`); lists own spacing between distinct items.

| Density     | Row gap |
| ----------- | ------- |
| compact     | 2px     |
| comfortable | 4px     |
| spacious    | 6px     |

Published on the same density selectors as copy scale (`ui-card--*`, `ui-alert--*`,
`ui-list--*`, `ui-identity-row--*`, `dash-entity-anatomy--*`, …). Comfortable is the `:root` default when
no density ancestor is present. Status uses this gap only — no separate offset.

Embedded entity rows inside a `DestinationList` inherit row gap and copy vars from the list shell; they do not need `dash-entity-anatomy--*` unless overriding the list. Compact badge sizing, caption treatment, and `InlineMetadata` density still require an explicit anatomy `density` prop when those rules apply.

## Anatomy copy roles

Three typography roles share the density contract in [`copy-scale.css`](../src/components/copy-scale/copy-scale.css)
(`--ui-copy-title-*`, `--ui-copy-classification-*`, `--ui-copy-supporting-*` on the same density
selectors as cards, entity anatomy, and `ui-identity-row--*`). Comfortable defaults also publish on
`:root` for standalone rows without a density ancestor.

| Density     | Title (size / lh) | Classification (size / lh) | Supporting (size / lh) |
| ----------- | ----------------- | -------------------------- | ---------------------- |
| compact     | 14px / 20px       | 12px / 16px                | 12px / 16px            |
| comfortable | 16px / 22px       | 14px / 20px                | 14px / 20px            |
| spacious    | 18px / 26px       | 16px / 22px                | 14px / 20px            |

Titles use `ui-copy-title` (weight `--font-weight-heading`). Classification on
`IdentityRowHeadingLine` uses `.ui-identity-row__classification` (normal weight, muted
foreground). Supporting lines use `ui-copy-supporting` / `.ui-identity-row__supporting`.

## Tracks

```text
[slack-start] 1fr
[band]        minmax(var(--row-band-height), auto)
[meta]        auto
[status]      auto
[slack-end]   1fr
[row-end]
```

- **band** — the heading line and anything that must center on it. Minimum height is
  `--row-band-height` (`band` variant: `control` → compact control height, `media-xs` /
  `media-sm` → identity frame sizes). A taller band cell (e.g. media) grows the track.
- **meta** / **status** — secondary lines; collapse to 0 when empty.
- **slack gutters** — `1fr` tracks that only spanning cells cross. With indefinite height
  they resolve to 0, so a row's height is band + meta + status. When a spanning cell
  (`full` / `stretch`) is taller than that, CSS distributes the extra into the `fr` tracks
  only, so the gutters grow **evenly** and band/meta/status keep their positions relative
  to each other. That is what keeps a 36px stepper from pushing the heading down.

## Cell API

```ts
type RowAnatomyCellSpec<C extends string = RowColumn> =
  | { slot: 'band'; column: C }
  | { slot: 'meta'; column: 'content' | 'trailing' }
  | { slot: 'status'; column: 'content' | 'trailing' }
  | { slot: 'full'; column: C }
  | { slot: 'stretch'; column: 'trailing' }
```

| Slot      | Row placement                 | Self-alignment | Typical content                                 |
| --------- | ----------------------------- | -------------- | ----------------------------------------------- |
| `band`    | `[band]`                      | center         | Heading line, labeled action, media, grip/caret |
| `meta`    | `[meta]`                      | start          | Description, secondary price/quantity           |
| `status`  | `[status]`                    | start          | Status badges / annotations                     |
| `full`    | `[slack-start]` → `[row-end]` | center         | Ghost utilities, chevrons, steppers             |
| `stretch` | `[slack-start]` → `[row-end]` | stretch        | Full-height trailing chrome                     |

`RowAnatomyCell` renders the cell: it accepts the spec, children, and `data-*` attributes
only — **no `className` or `style`**. Column placement is inline `grid-column: <name>`;
track offsets live in the resolver, not in consumers. Hosts mark their grid root with
`rowAnatomyRootProps` (`data-row-anatomy`), and cells carry `data-row-anatomy-slot` /
`data-row-anatomy-column` for geometry checks and the Storybook anatomy overlay.

## Entity kind → cell

| Entity slot / trailing kind | Cell                                                                                  |
| --------------------------- | ------------------------------------------------------------------------------------- |
| leading utilities           | `band` / `leading` (caret, drag grip, **selection radio** via `SelectionTargetRadio`) |
| media                       | `stretch` / `media` (spans identity stack; band stays control height)                 |
| heading                     | `band` / `content`                                                                    |
| description                 | `meta` / `content`                                                                    |
| status                      | `status` / `content`                                                                  |
| `action`                    | `band` / `trailing`                                                                   |
| `utility`                   | `full` / `trailing`                                                                   |
| `indicator` chevron         | `full` / `trailing`                                                                   |
| `indicator` quantity        | `band` / `trailing`                                                                   |
| `group`                     | primary `band`, secondary `meta` (both `trailing`)                                    |

## No compensation rule

If a cell looks misaligned, fix the track or the resolver — never the consumer:

- No `self-center` / `self-start`, `items-*` on cell wrappers, `mt-*`, or
  `min-h-control-action-compact` inside entity anatomy/summary
  (`row-anatomy-alignment.guard.test.ts`).
- No per-consumer alignment props. `trailingAlign`, `headingBand`, `actionsAlign`, and
  `rowAlign` are retired — rhythm resolves inside the owning primitive
  (`resolveCollapsibleListItemHeaderActionsPlacement`, `resolveContentCardBodyCrossAxis`).
- A primitive that needs a new slot, variant, or override to fit is a **different
  anatomy** — document it below instead of bending the contract.

## Geometry verification

`@rpg/ui/storybook/row-anatomy-geometry` exports `expectRowAnatomyAligned(root, options)`
for Storybook play functions. It measures real layout and asserts band centers match the
band track, meta/status tops sit on their tracks, `full` cells center on the grid content
box, `stretch` cells fill it, and slack gutters are even. Stories using it:
`UI/RowAnatomy`, `Content/Entity/Alignment matrix`, and `Recipes/Cards and Rows`.

Row **action** hit targets (grip, remove, trailing icon ghosts) use compact semantic control
geometry (`iconGhostControlVariants` → `compact-control.css`) — not ad-hoc `size-*` or `h-*`
recipes in feature variants.

## Compatibility classification

Classification of the non-entity row primitives against the row-track contract. Rule: a
primitive that needs a new slot, variant, or override to fit is a different anatomy.

| Primitive                                                | Classification        | Evidence                                                                                                                                                                                                                                                                                                                                                                                                                 |
| -------------------------------------------------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `CollapsibleListItem` (default header)                   | **Different anatomy** | Header is a toolbar row (grip, caret, title, optional inline compact fields) with actions centered on the title row or stacked below via `resolveCollapsibleListItemHeaderActionsPlacement` (`headerActions` flex-col). Not a band/meta/status stack; headers can host form fields on field-row tracks. Fitting it would need a new "toolbar" slot. Entity hosts bypass via `rowLayout="entity-card"`.                   |
| `ArrayItemAnatomyGrid`                                   | **Different anatomy** | Rows are field tracks (`label` / `control` / `message`, `grid-rows-[auto_auto_auto]`) shared via subgrid with `Field.Root rowParticipation`. Grip/actions span all tracks and center — analogous to `full` cells — but the content tracks are field anatomy, not identity band/meta/status.                                                                                                                              |
| Legacy `ContentCard` shell                               | **Retired**           | Entity identity uses dashboard `EntityCard` + `EntityAnatomy` + `IdentityRow*`. Hub/roster tiles use generic `Card` + `IdentityRowHeadingLine`. Layout helpers in `content-card.variants.ts` remain for inset/copy only.                                                                                                                                                                                                 |
| `InteractiveListRow` (+ `ComboboxOptionRow`)             | **Different anatomy** | Two-root composition: the interactive hit area (`button` / `a`, often via `asChild`) wraps `startSlot` + `IdentityRow` + `endSlot`, and `trailingAction` is a sibling outside the hit area with its own divider. Row-track cells must be direct grid children, which would split the single interactive element. Identity text already shares `IdentityRowHeadingLine` / `IdentityRowSupporting` with the entity family. |
| `SelectionOptionCard`                                    | **Different anatomy** | Vertical card stack: optional header row (eyebrow, `headerStartSlot`, density-owned `headerAction` / `headerMenu`) above title, description, summary lines, and embedded content. Not a single identity row.                                                                                                                                                                                                             |
| `SelectionSummaryCard` + Quick NPC starting-choices grid | **Different anatomy** | Key/value tables: `dl` rows with label / value / action columns plus a helper row; Quick NPC uses a `grid-cols-[max-content_minmax(0,1fr)_auto]` subgrid across category rows. Column alignment across rows is the contract, not per-row tracks. Selected-choice rows inside the Quick NPC panel are entity rows and already use the row-track contract.                                                                 |

## Heading accessories

Density for identity copy is published on ancestors (`.ui-card--*`, `ui-list--*`, `ui-identity-row--*`, `ui-content-card-heading--*`, `dash-entity-anatomy--*`) via [`copy-scale.css`](../src/components/copy-scale/copy-scale.css). Anatomy titles use `ui-copy-title` (or equivalent shell rules) for **size and `--font-weight-heading` (600)** at every density — density does not switch titles to body-emphasis. Generic **`Card`** + `IdentityRowHeadingLine` inside `CardHeader` inherits title size from the card shell without `contentCardHeadingScaleClass`.

| Card / identity density | Title copy | Title weight | Badge or `StatusIcon` beside the title line (`headingEnd`) |
| ----------------------- | ---------: | ------------ | ---------------------------------------------------------- |
| compact                 |    14 / 20 | 600          | `sm` via `headingBadge` / `EntityRowInlineBadge`           |
| comfortable             |    16 / 22 | 600          | `sm`                                                       |
| spacious                |    19 / 26 | 600          | `md`                                                       |

The same ladder applies to entity **status-lane** badges. [`EntitySummaryStatusItemView`](../../../apps/dashboard/src/features/content/lib/entity/summary/entity-summary-status.tsx) owns that density: its `density` prop (default `comfortable`) is authoritative, including search-hit status. Leading check and warning icons use `Icon size="owner"` so they follow the badge glyph (`sm` → 10px, `md` → 12px). See [entity-surfaces.md](../../../apps/dashboard/docs/entity-surfaces.md). Passive numeric **`headingEndValue`** on entity cards uses title-scale emphasis, not accessory sizing.

Managed inline badges do not take `size`. `IdentityRowHeadingLine` `headingBadge` requires `density` on that line and publishes `EntityRowInlineDensityProvider` for the badge. `EntitySummary` status items render `EntityRowInlineBadge` from the view's density prop (`compact` / `comfortable` → `sm`, `spacious` → `md`). `headingEnd` stays a free-form slot for non-badge accessories (price, count, plain text). Do not pass a pre-sized `Badge` through `headingEnd` or `headingBadge`.

Standalone `Badge` is unchanged. It still defaults to `md` and honors `size`. Card and row shells do not clamp badge CSS.

Title-line **icon actions** use a separate ladder. `resolveEntityRowInlineIconActionButtonSize` (package-internal, same `EntityRowInline*` heading-accessory vocabulary as `resolveEntityRowInlineBadgeSize`) maps density to an `ActionButton` icon size. The host publishes `--icon-size`; the glyph uses `size="owner"`.

| Card / identity density | Inline icon action size | Glyph                    |
| ----------------------- | ----------------------- | ------------------------ |
| compact                 | `icon-xs`               | 14px (`--icon-glyph-md`) |
| comfortable             | `icon-xs`               | 14px                     |
| spacious                | `icon-sm`               | 16px (`--icon-glyph-lg`) |

`RadioOptionCard` details uses this map (`ActionButton` `action="details"`). The resolver stays inside `@rpg/ui` until another package needs it.

**Header-end labeled actions** on `SelectionOptionCard`, declarative `Card` `header.action`, and entity anatomy trailing `kind: 'action'` labels share one ladder: `resolveSelectionOptionCardHeaderActionSize` (`compact` and `comfortable` → `xs`, `spacious` → `sm`). Picker `intent` rows still render `CatalogPickerRowAction` at hardcoded `xs`. Optional `headerMenu` on `SelectionOptionCard` sizes its ellipsis trigger with the same map as title-line icons (`compact` / `comfortable` → `icon-xs`, `spacious` → `icon-sm`). `md` is not a valid header-end text, entity trailing label, or trailing-icon size on compact or comfortable cards.

`IdentityRowHeadingLine` uses `items-center` on the outer flex row (title cluster vs the end slot) and
`items-baseline` inside the cluster for title + classification via `InlineMetadata`.

Card **footer** and Alert **actions** labeled-control sizing: [ui-architecture.md](./ui-architecture.md#card-footer-labeled-actions) (`resolveSurfaceActionButtonSize`).
