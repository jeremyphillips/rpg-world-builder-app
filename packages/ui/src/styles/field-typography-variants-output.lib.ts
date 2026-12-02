import type { FieldLabelPlacement } from '../components/ui/field.variants'
import {
  fieldHintTypographyVariants,
  fieldLabelVariants,
  fieldSupportingTypographyVariants,
} from '../components/ui/field.variants'
import type { FieldSizeToken } from '../components/ui/field-sizing.variants'

/** Layout utilities belong on `ui-field-label` CSS — not in `fieldLabelVariants` CVA output. */
export const BANNED_FIELD_LABEL_VARIANT_OUTPUT_PATTERNS: readonly RegExp[] = [
  /^(?:flex|inline-flex|contents)$/,
  /^min-h-/,
  /^gap-/,
  /^w-fit$/,
  /^self-start$/,
  /^items-/,
]

/** Supporting typography CVAs must not reintroduce raw tone utilities. */
export const BANNED_FIELD_SUPPORTING_TYPOGRAPHY_OUTPUT_PATTERNS: readonly RegExp[] = [
  /^text-muted-foreground$/,
  /^text-foreground$/,
]

const FIELD_SIZES = ['xs', 'sm', 'md', 'lg'] as const satisfies readonly FieldSizeToken[]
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

export function findUnownedFieldHintTypographyTokens(className: string): string[] {
  const violations: string[] = []
  for (const token of splitClassTokens(className)) {
    if (!token.startsWith('text-style-field-hint')) {
      violations.push(token)
    }
  }
  return violations
}

export function findUnownedFieldSupportingTypographyTokens(className: string): string[] {
  const violations: string[] = []
  for (const token of splitClassTokens(className)) {
    if (!token.startsWith('text-style-field-supporting')) {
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

export function collectFieldHintTypographyOutputs(): string[] {
  return FIELD_SIZES.map((size) => fieldHintTypographyVariants({ size }))
}

export function collectFieldSupportingTypographyOutputs(): string[] {
  return FIELD_SIZES.map((size) => fieldSupportingTypographyVariants({ size }))
}

/** Matches OptionalDisclosureInheritedLine `lineClass` composition. */
export function resolveOptionalDisclosureSupportingLineClass(size: FieldSizeToken = 'md'): string {
  return `ui-field-supporting ${fieldSupportingTypographyVariants({ size })}`.trim()
}
