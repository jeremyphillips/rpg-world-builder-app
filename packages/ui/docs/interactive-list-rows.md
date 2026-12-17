# Interactive list rows vs menu items

Selection lists and action menus are separate interaction families. They may share surface tokens; they do not share row chrome.

| Family             | Owner                                                            | Use when                                                                                       |
| ------------------ | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Selection list row | `InteractiveList` + `InteractiveListRow` / `ComboboxOptionRow`   | Listbox, combobox, picker, and search result rows with `role="option"` or navigable list links |
| Action menu item   | `DropdownMenuItem` + `DropdownMenuItemContent` / `MenuChoiceRow` | Commands in overlay menus (`role="menuitem"`)                                                  |

`MenuChoiceRow` is not an `InteractiveList` host. Rich menus (split-button chevron, entity action choice menus) use `ui-menu-item` with optional icon, label, and description only.

## List row state precedence

States are orthogonal. Lower layers do not replace the accent rail; highlight adds rail + fill together via compound classes on `interactiveListRowChromeVariants`.

| State                           | Visual                        | Classes / tokens                                                                                                                                            |
| ------------------------------- | ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Rest                            | Transparent row on list shell | `--ui-row-bg: transparent`; shell publishes `--ui-surface-bg` (`--surface-lift` on `.ui-interactive-list`, `--background` on `.ui-interactive-list__panel`) |
| Pointer hover (unselected)      | Surface hover mix             | `--hover` → `--ui-row-bg-hover: var(--ui-surface-hover-bg)`                                                                                                 |
| Pressed (unselected)            | Surface pressed mix           | `:active` on `.ui-interactive-row--hover`                                                                                                                   |
| Keyboard highlight (unselected) | Hover fill + left rail        | `--highlight-list` + `--rail`                                                                                                                               |
| Persistent selection            | Selected fill                 | `--fill-surface` → `--ui-row-bg: var(--ui-surface-selected-bg)`                                                                                             |
| Keyboard highlight (selected)   | Selected fill + rail          | `--highlight-list-selected` + `--rail`                                                                                                                      |
| Selected + pointer hover        | Selected fill unchanged       | `--fill-surface` hover/active rules on `.ui-interactive-row--fill-surface`                                                                                  |
| Disabled                        | Muted, no pointer             | `--state-disabled`                                                                                                                                          |

**Highlight vs selection vs focus:** `highlighted` is the transient listbox/combobox cue (arrow keys, `mouseenter`). `selected` is the persisted value (`aria-selected` on options). Focus rings live on the interactive child (`button`, `a`) via `interactiveFocusVariants`, not on row fill.

Surface hover and pressed mixes come from [surface-interaction.css](../src/components/surface/surface-interaction.css) on painted publishers (list shell, panel, card, popover, canvas `:root`, …) — the same 94% / 88% recipe as interactive cards, without composing `ui-card` chrome.

## List density (typography and row geometry)

`InteractiveList` and `DestinationList` publish **`ui-list ui-list--{density}`** on the list root. Copy-scale variables (`--ui-copy-title-*`, anatomy row gap, and related tokens) come from [copy-scale.css](../src/components/copy-scale/copy-scale.css) on those modifiers. Row padding and destination insets are owned per component in [interactive-list.css](../src/components/list/interactive-list.css) and [destination-list.css](../src/components/list/destination-list.css) — comfortable values on base rules, compact/spacious overrides scoped under `.ui-list--compact|spacious`. Set **`density`** on `InteractiveList` for in-page/card lists; popover-hosted lists (combobox, dropdown, searchable unit select, link picker) use **`POPOVER_INTERACTIVE_LIST_DENSITY`** (`compact`) via `InteractiveListPanel` default or an explicit prop. Do not size individual rows.

## Group section bands

Use [`ListGroupHeading`](../src/components/list/list-group-heading.client.tsx) for the faint band above grouped rows (`label`, optional `count`, `first`, `follows`). It wraps `Eyebrow` at **`xs`** and owns padding, borders, and count styling in [list-group-heading.css](../src/components/list/list-group-heading.css). Place headings **outside** the `InteractiveList` shell so row adjacency borders stay correct. Row-level type labels belong on [`IdentityRow`](../src/components/list/identity-row.client.tsx) (`classification`), not on the section band. Consumers: `ButtonDropdown` groups, global search preview sections, optional `InteractiveListPanel.listGroupHeading`.

## Empty list copy

[`InteractiveListEmpty`](../src/components/list/interactive-list.client.tsx) is static `<p>` copy inside a list shell — not a row, not selectable. Default alignment is centered for popovers; pass **`align="start"`** for flush master-detail rails (compact horizontal inset via `ui-interactive-list__empty--start` in [interactive-list.css](../src/components/list/interactive-list.css)).

- **Whole-list empty:** one `InteractiveListEmpty` when every row is gone (flat master-detail) or when a popover search/filter yields no items.
- **Per-section empty (master-detail):** dashboard `MasterDetailListPanel` renders `InteractiveList` + `InteractiveListEmpty align="start"` under the section header when a group's `items` array is empty. Copy resolves in dashboard `lib/master-detail/master-detail-constants.ts`: optional `emptyLabel`, else lowercased string `title` via `masterDetailEmptySectionLabel`, else flat `masterDetailEmptyListLabel(itemNoun)`. Do not reuse this for `ButtonDropdown` grouped acquisition menus — those omit empty groups by design.

## Drill-in chevron

Selectable list rows that navigate or open detail (for example master-detail list rails) use `NavigationChevron` in `endSlot`, typically `size="lg"`. Do not pass a raw `chevron-right` icon or foreground color on the slot wrapper — see [icon-registry.md](./icon-registry.md#semantic-maps).

## Menu item contract

`ui-menu-item` owns padding, type, and `data-highlighted` / focus wash (`--row-hover-bg`, foreground unchanged). Optional description uses `ui-menu-item__description` and stays `muted-foreground` when highlighted. Submenu triggers keep `data-state="open"` accent treatment. Checkbox and radio items are unchanged (`DropdownMenuCheckboxItem`, `DropdownMenuRadioItem`).
