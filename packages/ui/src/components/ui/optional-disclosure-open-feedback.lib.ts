import type { FieldHintPosition } from './field.variants'

/** Stable hint id for optional disclosure shells — matches {@link Field.Root} leaf fields. */
export function optionalDisclosureHintId(controlId: string): string {
  return `${controlId}-hint`
}

/** Stable error id for optional disclosure validation in the message track. */
export function optionalDisclosureErrorId(controlId: string): string {
  return `${controlId}-error`
}

/**
 * When an optional field is open inside an anatomy row, below-control hints and errors
 * belong on the disclosure message track instead of the nested leaf control.
 */
export function resolveOptionalDisclosureHoistedFeedback(input: {
  hoist: boolean
  error?: string
  hint?: string
  hintPosition?: FieldHintPosition
}): { hint?: string; error?: string } {
  if (!input.hoist) return {}
  if (input.error) return { error: input.error }
  if (input.hint && (input.hintPosition ?? 'below-control') === 'below-control') {
    return { hint: input.hint }
  }
  return {}
}
