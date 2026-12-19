import type { CSSProperties } from 'react'

import { findBannedClassTokens } from './field-typography-variants-output.lib'

/** Composition classes owned by button wrappers — not consumer layout. */
export const BUTTON_ALLOWED_COMPOSITION_CLASS_PREFIXES = [
  'ui-split-button__',
  'ui-radio-card__',
  'ui-data-table__',
  'dash-global-search-trigger',
] as const

/**
 * Consumer `className` on Button surfaces — external layout only.
 * Geometry, typography, ink, state chrome, and semantic modifier injection are owned by `ui-button` CSS.
 */
export const BANNED_BUTTON_CONSUMER_CLASS_PATTERNS: readonly RegExp[] = [
  /^!?h-[\w./[\]-]+$/,
  /^!?min-h-/,
  /^!?max-h-/,
  /^!?p[xytblr]?-[\w./[\]-]+$/,
  /^!?gap-[\w./[\]-]+$/,
  /^!?text-(?:xs|sm|base|lg|xl|2xl|3xl|fine|style|primary|destructive|foreground|muted)/,
  /^!?font-/,
  /^!?leading-/,
  /^!?tracking-/,
  /^!?border(?:-|$)/,
  /^!?rounded/,
  /^!?bg-/,
  /^!?shadow/,
  /^!?ring/,
  /^!?outline/,
  /^!?underline/,
  /^!?decoration-/,
  /^!?opacity-/,
  /^ui-button(?:--|$)/,
  /^ui-button__/,
  /^text-action-/,
  /^font-body-emphasis$/,
  /^!?hover:/,
  /^!?focus:/,
  /^!?active:/,
  /^!?disabled:/,
  /^!?data-\[/,
  /^\[&[:_]/,
  /^\[&_svg\]/,
  /^\[&>svg\]/,
  /^!?w-auto$/,
  /^!?w-\d/,
  /^!?w-\[/,
  /^!?size-/,
]

/** Layout utilities consumers may apply on the button host (margin, placement, flex participation, width bands). */
export const ALLOWED_BUTTON_CONSUMER_CLASS_PATTERNS: readonly RegExp[] = [
  /^!?m[trblxy]?-/,
  /^!?-m[trblxy]?-/,
  /^!?order-/,
  /^!?col-span-/,
  /^!?row-span-/,
  /^!?self-/,
  /^!?justify-self-/,
  /^!?place-self-/,
  /^!?shrink-0$/,
  /^!?grow$/,
  /^!?grow-0$/,
  /^!?flex-1$/,
  /^!?basis-/,
  /^!?w-full$/,
  /^!?w-fit$/,
  /^!?hidden$/,
  /^!?block$/,
  /^!?inline-block$/,
  /^!?contents$/,
  /^!?(?:sm|md|lg|xl|2xl):/,
  /^!?z-/,
]

function isAllowedCompositionClass(token: string): boolean {
  return BUTTON_ALLOWED_COMPOSITION_CLASS_PREFIXES.some((prefix) => token.startsWith(prefix))
}

function splitClassTokens(className: string): string[] {
  return className.split(/\s+/).filter(Boolean)
}

export function findBannedButtonConsumerClasses(className: string | undefined): string[] {
  if (!className) return []

  const violations = new Set<string>()

  for (const token of splitClassTokens(className)) {
    if (isAllowedCompositionClass(token)) continue

    const banned = findBannedClassTokens(token, BANNED_BUTTON_CONSUMER_CLASS_PATTERNS)
    if (banned.length > 0) {
      for (const match of banned) violations.add(match)
      continue
    }

    const allowed = ALLOWED_BUTTON_CONSUMER_CLASS_PATTERNS.some((pattern) => pattern.test(token))
    if (!allowed) {
      violations.add(token)
    }
  }

  return [...violations].sort()
}

const BANNED_BUTTON_CONSUMER_STYLE_KEYS = [
  'height',
  'minHeight',
  'maxHeight',
  'width',
  'minWidth',
  'maxWidth',
  'padding',
  'paddingTop',
  'paddingRight',
  'paddingBottom',
  'paddingLeft',
  'gap',
  'rowGap',
  'columnGap',
  'fontSize',
  'fontWeight',
  'lineHeight',
  'letterSpacing',
  'color',
  'background',
  'backgroundColor',
  'border',
  'borderRadius',
  'boxShadow',
  'textDecoration',
  'opacity',
] as const satisfies readonly (keyof CSSProperties)[]

export function findBannedButtonConsumerStyleKeys(style: CSSProperties | undefined): string[] {
  if (!style) return []
  const violations: string[] = []
  for (const key of BANNED_BUTTON_CONSUMER_STYLE_KEYS) {
    if (style[key] != null && style[key] !== '') {
      violations.push(key)
    }
  }
  return violations
}

export type ButtonWidthAllocation = 'fit' | 'full'

export function resolveButtonWidthClasses(width?: ButtonWidthAllocation): string | undefined {
  if (width === 'fit') return 'w-fit shrink-0'
  if (width === 'full') return 'w-full'
  return undefined
}
