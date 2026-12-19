/**
 * Migrated semantic-control CVA modules — geometry lives in co-located `*.css`.
 * Variants map intent to `ui-*` modifiers only (no raw Tailwind height/padding/type/svg sizing).
 */
export const MIGRATED_SEMANTIC_CONTROL_VARIANT_FILES = [
  'packages/ui/src/components/alert/alert.variants.ts',
  'packages/ui/src/components/status/badge.variants.ts',
  'packages/ui/src/components/button/button.variants.ts',
  'packages/ui/src/components/card/card.variants.ts',
  'packages/ui/src/components/choice/choice-control.variants.ts',
  'packages/ui/src/components/status/chip.variants.ts',
  'packages/ui/src/components/status/inline-inactive-status.variants.ts',
  'packages/ui/src/components/drag-drop/drag-handle.variants.ts',
  'packages/ui/src/components/popover/dropdown-menu-choice.variants.ts',
  'packages/ui/src/components/panel/empty-panel.variants.ts',
  'packages/ui/src/components/field/anatomy/field-control.variants.ts',
  'packages/ui/src/components/field/anatomy/field-input-chrome.variants.ts',
  'packages/ui/src/components/field/anatomy/floating-label-field.variants.ts',
  'packages/ui/src/components/field/groups/grouped-segment.variants.ts',
  'packages/ui/src/components/icon-ghost-control/icon-ghost-control.variants.ts',
  'packages/ui/src/components/field/primitives/input/input-action-group.variants.ts',
  'packages/ui/src/components/panel/inset-panel.variants.ts',
  'packages/ui/src/components/list/interactive-list.variants.ts',
  'packages/ui/src/components/list/interactive-row.variants.ts',
  'packages/ui/src/components/field/joined-pair-field/joined-pair-field.variants.ts',
  'packages/ui/src/components/popover/popover-content.variants.ts',
] as const

/** Raw geometry utilities forbidden in migrated variant modules. */
export const BANNED_SEMANTIC_CONTROL_GEOMETRY_PATTERNS: readonly RegExp[] = [
  /\bh-\d[\w.-]*/g,
  /\bpx-[\w.-]+/g,
  /\btext-(?:xs|sm|md|base)\b/g,
  /\[(?:&_svg|&>svg)\]:size-[\w.-]+/g,
]

export function stripTypeScriptComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')
}

/**
 * Production paths scanned for forbidden Button consumer chrome overrides
 * (`className` / `style` on Button surfaces). Stories and tests are excluded.
 */
export const SEMANTIC_CONTROL_BUTTON_CONSUMER_SCAN_FILES = [
  'apps/dashboard/src/lib/actions/blocker/action-blocker-references.tsx',
  'apps/dashboard/src/lib/usage-references/usage-reference-group-list.tsx',
  'packages/ui/src/components/field/editable-grid-field/editable-grid.client.tsx',
  'packages/ui/src/components/field/json-field/json-field.client.tsx',
  'apps/dashboard/src/features/media/components/media-manager/media-image-details.tsx',
  'packages/ui/src/components/rich-text/rich-text-editor-toolbar.client.tsx',
  'packages/ui/src/components/rich-text/rich-text-link-picker.client.tsx',
  'packages/ui/src/components/rich-text/rich-text-table-embed-node.client.tsx',
  'packages/ui/src/components/notification/notification-bell.client.tsx',
  'apps/dashboard/src/features/global-search/components/topbar/global-search-trigger.tsx',
  'packages/ui/src/form/renderers/fields/select/select-field-renderer-views.client.tsx',
  'apps/dashboard/src/features/content/feats/components/requirement-editor.tsx',
  'apps/dashboard/src/features/content/components/table-builder/modal/internal/extended-progression-dock.tsx',
  'apps/bench/src/features/bench/components/ticket-card-move-menu.tsx',
  'apps/bench/src/features/tickets/components/ticket-card-backlog-menu.tsx',
  'packages/ui/src/components/icon/disclosure-chevron-trigger.client.tsx',
  'packages/ui/src/components/selection-option-card/selection-option-card.client.tsx',
  'packages/ui/src/components/field/anatomy/field-recommendation.client.tsx',
] as const

/** Heuristic: className string literals with banned geometry/ink on Button hosts. */
export const BANNED_BUTTON_CONSUMER_SOURCE_PATTERNS: readonly RegExp[] = [
  /className=["'`][^"'`]*\bh-auto\b/g,
  /className=["'`][^"'`]*\bh-7\b/g,
  /className=["'`][^"'`]*\bw-7\b/g,
  /className=["'`][^"'`]*\bsize-7\b/g,
  /className=["'`][^"'`]*\bsize-8\b/g,
  /className=["'`][^"'`]*\bp-0\b/g,
  /className=["'`][^"'`]*\bmax-w-full\b/g,
  /className=["'`][^"'`]*\btext-control-action-xs\b/g,
  /className=["'`][^"'`]*\bpx-0\b/g,
  /className=["'`][^"'`]*\btext-primary\b/g,
  /className=["'`][^"'`]*\btext-xs\b/g,
  /className=["'`][^"'`]*\btext-style-label\b/g,
  /className=["'`][^"'`]*\bfont-normal\b/g,
  /className=["'`][^"'`]*\bpy-0\b/g,
  /className=["'`][^"'`]*\bbg-accent\b/g,
  /className=["'`][^"'`]*\bhover:bg-accent\b/g,
]

const BUTTON_HOST_SOURCE =
  /<(?:Button(?:Link)?|ActionButton)\b[\s\S]*?(?:\/>|<\/(?:Button(?:Link)?|ActionButton)>)/g

export function findBannedButtonConsumerSourceOverrides(source: string): string[] {
  const stripped = stripTypeScriptComments(source)
  const violations = new Set<string>()
  for (const hostMatch of stripped.matchAll(BUTTON_HOST_SOURCE)) {
    const hostSource = hostMatch[0]!
    for (const pattern of BANNED_BUTTON_CONSUMER_SOURCE_PATTERNS) {
      for (const match of hostSource.matchAll(pattern)) {
        violations.add(match[0]!.slice(0, 80))
      }
    }
  }
  return [...violations].sort()
}

export function findBannedSemanticControlGeometry(source: string): string[] {
  const stripped = stripTypeScriptComments(source)
  const violations = new Set<string>()

  for (const pattern of BANNED_SEMANTIC_CONTROL_GEOMETRY_PATTERNS) {
    for (const match of stripped.matchAll(pattern)) {
      violations.add(match[0]!)
    }
  }

  return [...violations].sort()
}
