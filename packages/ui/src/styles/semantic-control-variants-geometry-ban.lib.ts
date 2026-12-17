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
