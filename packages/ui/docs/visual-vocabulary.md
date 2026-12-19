# Visual vocabulary

Phase 1 contract for semantic tone, visual emphasis, content hierarchy, and
composable chrome. Types live in
[`visual-vocabulary.types.ts`](../src/components/visual-vocabulary/visual-vocabulary.types.ts);
resolvers in [`chrome.variants.ts`](../src/components/chrome/chrome.variants.ts).

See also [design tokens](./design-tokens.md) for Layer 1–3 mechanics.

## Dimensions

| Dimension         | Type               | Phase 1 export? | Rules                                                                                                                                                                                                                                                                                      |
| ----------------- | ------------------ | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Semantic tone     | `SemanticTone`     | Yes             | Meaning only — `neutral`, `info`, `success`, `warning`, `destructive`                                                                                                                                                                                                                      |
| Visual emphasis   | `VisualEmphasis`   | Yes             | `faint` \| `subtle` \| `default` \| `strong` — **not** `plain`                                                                                                                                                                                                                             |
| Card surface tone | `CardSurfaceTone`  | Yes             | `transparent` → transparent rest \| `quiet` → `--surface-lift` \| `subtle` → `--surface-subtle` \| `strong` → `--surface-strong`; shared `color-mix` hover/pressed and `--ui-surface-selected-bg` — via `ui-card` modifiers and `tone` props. **Not** `elevation="subtle"` (shadow depth). |
| Elevation         | `SurfaceElevation` | Yes (type only) | On `SurfaceConfig`, not `ChromeConfig` until subsystem migration                                                                                                                                                                                                                           |
| Content hierarchy | `ContentTone`      | Yes             | Prefer over new `muted` variant values                                                                                                                                                                                                                                                     |
| Component state   | (doc only)         | **No**          | `inactive` \| `selected` \| `invalid` \| `disabled` — export when an API consumes it                                                                                                                                                                                                       |
| Chrome shape      | `ChromeVariant`    | Yes             | Separate from tone/emphasis                                                                                                                                                                                                                                                                |

## Rules

- **`status.tone`** → icon + primary status label only. `detail`, `secondary`, and
  section `legend` use `ContentTone.secondary` (`text-muted-foreground` / `Text variant="muted"`).
- **Accent chrome** — neutral/faint semantic shell + semantic pseudo-rail + **no**
  semantic perimeter (`border-border-subtle` at faint emphasis).
- **Panel / callout** — semantic background + semantic perimeter + **no** rail (Phase 2+).
- **Untreated surface** — `{ variant: 'plain' }` or omit `chrome` entirely. Absence of
  emphasis is not a `VisualEmphasis` value; `plain` ∉ `VisualEmphasis`.

## Chrome resolvers (Phase 1)

Shell and accent are structurally separate; compose at `resolveChromeClasses`.

| Function                     | Responsibility                                      |
| ---------------------------- | --------------------------------------------------- |
| `resolveChromeShellClasses`  | Border + background wash                            |
| `resolveChromeAccentClasses` | Pseudo-rail only (`before:` geometry)               |
| `resolveChromeClasses`       | Composes shell + accent when `variant === 'accent'` |

**Supported matrix** (`SupportedSemanticChrome` — closed union):

| Combo              | Shell                                        | Accent                                    |
| ------------------ | -------------------------------------------- | ----------------------------------------- |
| `warning × faint`  | `bg-warning-faint` + `border-border-subtle`  | `before:bg-semantic-warning-accent-faint` |
| `warning × subtle` | `bg-warning-subtle` + `border-warning-muted` | `before:bg-semantic-warning-border`       |
| `neutral × subtle` | `bg-surface-muted` + `border-border-subtle`  | (none)                                    |

Pseudo-rail geometry: `before:absolute before:inset-y-0 before:left-0 before:w-0.5
before:rounded-full`. Never `border-l-2` on `rounded-md` accent shells.

**Accent shell left edge:** when a pseudo-rail spans the shell height, the shell uses square
left corners (`rounded-tl-none rounded-bl-none`) and keeps right-side radius
(`rounded-tr-md rounded-br-md`). A full `rounded-md` perimeter would draw corner arcs the rail
cannot reach — producing a visible gap between the wash border and the accent stroke.
Centralized in `resolveChromeBodyLayoutClasses('summary-accent')`.

## Tokens (Phase 1)

| Token                             | Role                                                                            |
| --------------------------------- | ------------------------------------------------------------------------------- |
| `--warning-faint`                 | Wash — visibly lighter than `warning-subtle`, distinct from surrounding surface |
| `--semantic-warning-accent-faint` | Pseudo-rail accent only — perimeter stays neutral at faint emphasis             |

Namespace: `bg-warning-faint` (wash) vs `text-semantic-warning` (label) vs
`semantic-warning-accent-faint` (rail).

## Phase 2 — surface and chrome migration

`SurfaceConfig` replaces `FieldSurfaceVariant` / `InsetPanelSurface` string literals:

| Legacy               | `SurfaceConfig`                              |
| -------------------- | -------------------------------------------- |
| `base` / flat canvas | `CANVAS_SURFACE` (`{ elevation: 'canvas' }`) |
| `raised`             | `{ elevation: 'raised' }`                    |
| `subtle`             | `{ emphasis: 'subtle', elevation: 'flat' }`  |
| `muted`              | `{ emphasis: 'default', elevation: 'flat' }` |
| `strong`             | `{ emphasis: 'strong', elevation: 'flat' }`  |
| `sunken` (inset)     | `{ elevation: 'sunken' }`                    |

Empty-state container policy and call-site inventory: [empty-state-containers.md](./empty-state-containers.md).

`resolveSurfaceClasses` in [`surface.variants.ts`](../src/components/surface/surface.variants.ts) resolves neutral and semantic washes.

Group `chrome` panel / outline / callout variants use `ChromeConfig` (`tone`, `emphasis`, `elevation`, `borderAccent`) and delegate to [`chrome.variants.ts`](../src/components/chrome/chrome.variants.ts). Inset, divider, and legend-rail accent remain field-group-specific.

Container chrome uses `surface?: SurfaceConfig` and `tone?: SemanticSurfaceTone` (replaces `status`).

## Migration map (Phase 1 + 2)

| Current                                 | Intent                   | Target                                                                        |
| --------------------------------------- | ------------------------ | ----------------------------------------------------------------------------- | ------- | ------------------ |
| `FieldSurfaceVariant.base`              | untreated flat plane     | `{ variant: 'plain' }` + `SurfaceConfig { elevation: 'flat' }` when migrating |
| `...raised`                             | card elevation           | `SurfaceConfig { elevation: 'raised' }`                                       |
| `...subtle`                             | light wash               | `emphasis: 'subtle'`, `elevation: 'flat'`                                     |
| `...muted`                              | secondary panel          | `emphasis: 'subtle'` on `bg-surface-muted` recipe                             |
| `...strong`                             | dense chrome             | `emphasis: 'strong'`                                                          |
| `SemanticSurfaceTone` + container       | semantic callout         | `{ tone, emphasis: 'subtle' }`                                                |
| `BorderStrength`                        | neutral border intensity | shared `subtle                                                                | default | strong` vocabulary |
| `FieldGroupSummary.surface: 'inactive'` | warning accent shell     | `chrome: { variant: 'accent', tone: 'warning', emphasis: 'faint' }`           |
| `status.indicator: 'inactive'`          | icon shape               | keep as **indicator**, not state vocabulary                                   |
| `status.tone: 'positive'`               | success status           | `tone: 'success'`                                                             |

## Inactive unavailable label (`InlineInactiveStatus`)

Circle-slash **Unavailable** / inactive copy is owned by `@rpg/ui`
[`InlineInactiveStatus`](../src/components/status/inline-inactive-status.client.tsx).
Presentation uses semantic classes `ui-status-label`, `ui-status-label--inactive`, and a
size modifier (`ui-status-label--xs` \| `ui-status-label--sm`). Do **not** hand-roll
warning-colored `CircleSlash` + label pairs in product code.

| Context                            | `size` | Examples                                                                                                   |
| ---------------------------------- | ------ | ---------------------------------------------------------------------------------------------------------- |
| Nav / list rails                   | `xs`   | Master-detail list rows, campaign-access metadata, vocabulary hub chips                                    |
| Editor chrome / summary disclosure | `sm`   | Field-group summary trigger, editor header lines, preview rail, EntitySummary `kind: 'inactive'` (default) |

Place the component inside a single `InlineMetadata.Item` when it shares a metadata row with
`detail` or other segments — see [inline-metadata.md](./inline-metadata.md#status-dot--label-in-metadata-rows).

Storybook: **Components/InlineInactiveStatus**.

## Reference case — campaign availability (unavailable)

Collapsed summary disclosure for unavailable campaign access:

```ts
{
  status: { label: 'Unavailable', tone: 'warning', indicator: 'inactive' },
  detail: 'DM only',
  chrome: { variant: 'accent', tone: 'warning', emphasis: 'faint' },
}
```

Field-group triggers map `indicator: 'inactive'` to `InlineInactiveStatus` (`size="sm"`).
Status, detail, and the edit affordance share one line; the summary omits a `secondary`
consequence line.

| Element             | Treatment                                              |
| ------------------- | ------------------------------------------------------ |
| Left accent rail    | `resolveChromeAccentClasses` — warning faint           |
| `Unavailable` label | `InlineInactiveStatus` — not raw semantic text classes |
| Edit affordance     | `aria-hidden` pencil icon on the single trigger button |
| `DM only` detail    | `text-muted-foreground`                                |
| Section legend      | `Text variant="muted"`                                 |

Expanded state stays visually neutral (inset chrome only). Validate in Storybook
light and dark: **Content → Campaign Access → SectionUnavailable** and
**Forms/Layout/FieldGroup → SummaryDisclosure**.

Dashboard resolver: `resolveCampaignAccessSummary` in
`apps/dashboard/src/features/content/lib/campaign-access/campaign-access-summary.ts`.
