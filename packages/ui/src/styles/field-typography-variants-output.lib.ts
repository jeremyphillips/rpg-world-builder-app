import type { FieldLabelPlacement } from '../components/field/anatomy/field.variants'
import {
  fieldHintPresentationVariants,
  fieldLabelVariants,
} from '../components/field/anatomy/field.variants'
import type { FieldSizeToken } from '../components/field/anatomy/field-sizing.variants'

/** Layout utilities belong on `ui-field-label` CSS — not in `fieldLabelVariants` CVA output. */
export const BANNED_FIELD_LABEL_VARIANT_OUTPUT_PATTERNS: readonly RegExp[] = [
  /^(?:flex|inline-flex|contents)$/,
  /^min-h-/,
  /^gap-/,
  /^w-fit$/,
  /^self-start$/,
  /^items-/,
]

/** Summary line elements must not reintroduce raw tone utilities. */
export const BANNED_FIELD_SUMMARY_TYPOGRAPHY_OUTPUT_PATTERNS: readonly RegExp[] = [
  /^text-muted-foreground$/,
  /^text-foreground$/,
]

const FIELD_LABEL_PLACEMENTS = [
  'default',
  'inlineSwitch',
  'inlineCheckbox',
] as const satisfies readonly FieldLabelPlacement[]
const FIELD_LABEL_COPY = [false, true] as const

function splitClassTokens(className: string): string[] {
  return className.split(/\s+/).filter(Boolean)
}

export function findBannedClassTokens(className: string, patterns: readonly RegExp[]): string[] {
  const violations = new Set<string>()
  for (const token of splitClassTokens(className)) {
    for (const pattern of patterns) {
      if (pattern.test(token)) {
        violations.add(token)
      }
    }
  }
  return [...violations].sort()
}

export function findUnownedFieldLabelVariantTokens(className: string): string[] {
  const violations: string[] = []
  for (const token of splitClassTokens(className)) {
    if (!token.startsWith('ui-field-label')) {
      violations.push(token)
    }
  }
  return violations
}

export function findUnownedFieldHintPresentationTokens(className: string): string[] {
  const violations: string[] = []
  for (const token of splitClassTokens(className)) {
    if (!token.startsWith('ui-field-hint')) {
      violations.push(token)
    }
  }
  return violations
}

export function findUnownedFieldSummaryTokens(className: string): string[] {
  const violations: string[] = []
  for (const token of splitClassTokens(className)) {
    if (!token.startsWith('ui-field-summary')) {
      violations.push(token)
    }
  }
  return violations
}

export function collectFieldLabelVariantOutputs(): string[] {
  const outputs: string[] = []
  for (const copy of FIELD_LABEL_COPY) {
    for (const placement of FIELD_LABEL_PLACEMENTS) {
      outputs.push(fieldLabelVariants({ placement, copy }))
    }
  }
  return outputs
}

export function collectFieldHintPresentationOutputs(): string[] {
  return [false, true].map((withIcon) =>
    fieldHintPresentationVariants({ withIcon: withIcon ? true : false }),
  )
}

/** Matches OptionalDisclosureInheritedLine block class (presentation size on the element). */
export function resolveOptionalDisclosureSupportingLineClass(_size: FieldSizeToken = 'md'): string {
  return 'ui-field-summary'
}
