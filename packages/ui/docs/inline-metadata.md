# Inline metadata

Compact inline labels (`Weapon · 1d6 Piercing`) share one spacing contract across strings and JSX.

## String SSOT (`@rpg/contracts`)

- `joinInlineMetadata(parts)` — drops null/undefined/false/blank strings; keeps numbers (including `0`); joins with `·` (word spaces around the middle dot).
- `formatInlineMetadataTail(parts)` — same predicate as `joinInlineMetadata`, but prefixes the joined tail with a leading `·` for copy rendered after separate primary text (for example field-group “Unsaved” suffix spans).
- `INLINE_METADATA_SEPARATOR` — the glyph only (`·`); do not hand-roll `·` in production code.

Import from `@rpg/contracts/primitives`.

## JSX SSOT (`@rpg/ui`)

- `<InlineMetadata role="…" density="…">` with required `<InlineMetadata.Item>` children.
- `role`: `heading` (foreground) or `supporting` (`text-muted-foreground`).
- `density`: `compact` or `comfortable` (nowrap separator horizontal margin only).
- `wrap`: default `true` for supporting (inline flow, nbsp glue around `·`); `false` for nowrap flex rows (glyph-only `·` with density margin).
- `align`: nowrap only — `baseline` (default, text) or `center` (icon + label). Centers both the root row and each item’s separator + content.

Host components own font size, weight, and line-height; `InlineMetadata` only sets role tone and separator layout. Each separator mode uses one spacing mechanism (margin when `wrap={false}`, nbsp glue when `wrap`). Nowrap separators are an `inline-flex` box that centers the glyph — do not also put word spaces in the separator text.

## String vs JSX

- Whole-line truncation, `title`, `aria-label`, tooltips, and API/search secondary text → `joinInlineMetadata`.
- Per-item styling, badges, links, responsive visibility, or truncating title with fixed tail → `InlineMetadata` (use `Item truncate` where needed).

### Status dot + label in metadata rows

When a leading indicator and its status word belong together (hero campaign meta, field-group
summary `indicator: 'dot'`), render **`StatusDot` with `label`** inside a **single**
`InlineMetadata.Item`. Inter-segment `·` separators come from `InlineMetadata` only — do not split
the dot and label into separate items. Plain text segments and optional `detail` tail items stay
separate. Field-group unavailable rows pair the inactive slash and label in one item the same way.

### Mixed badge + text lines

Dashboard entity status with `statusComposition: 'metadata'` mixes badges and text in one
`<InlineMetadata role="supporting" wrap>` line (`[Cannot afford] · Required by class`). Each item
is wrapped in `InlineMetadata.Item`. Text renders as an inline span, and badges keep their
density sizing. Badge baseline alignment inside inline flow belongs in
`inline-metadata.variants.ts`, not in consumers. Detail:
[entity-surfaces.md](../../../apps/dashboard/docs/entity-surfaces.md#entitysummary-status-lane).

## Exemptions (not metadata separators)

- Validation prose in spellcasting progression messages and class capacity progression.
- Action control-group dots (toolbar / bulk action chrome) — allowlisted files only.
- `in-page-section-nav.lib.ts` hierarchy labels (`Section · Leaf`).
- Design-token story helpers and dev harness readouts.

## Known architectural gap: surface density ownership

InlineMetadata currently requires an explicit `density` because density ownership
is not consistently modeled across dashboard surfaces.

During the initial migration, several card-like and summary surfaces had no
authoritative compact/comfortable density. This is treated as an architectural
gap rather than a responsibility of InlineMetadata.

Future direction:

- card/surface primitives should own density at their outer boundary;
- shared anatomy should inherit or receive that density;
- leaf presentation primitives such as InlineMetadata should consume the
  resolved density rather than independently infer it;
- feature components should not invent local density defaults.

Until that foundation exists, ambiguous consumers must choose density explicitly.
That is intentional for this migration: passing `density` at each leaf is
acceptable when the host surface has not yet adopted a shared density token.
Do not introduce a global InlineMetadata default to conceal missing surface
density ownership.

Candidate surfaces identified during the migration:

- CampaignMetaLine
- admin header/meta surfaces
- EquipmentResourceSummary
- EmphasisDetailLine
- CatalogMetadataRenderer
- PreviewRail
- content-access metadata
- progression dock
