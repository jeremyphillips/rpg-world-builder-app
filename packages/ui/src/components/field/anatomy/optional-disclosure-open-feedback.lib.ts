/** Stable hint id for optional disclosure shells — matches {@link Field.Root} leaf fields. */
export function optionalDisclosureHintId(controlId: string): string {
  return `${controlId}-hint`
}

/** Stable error id for optional disclosure validation in the message track. */
export function optionalDisclosureErrorId(controlId: string): string {
  return `${controlId}-error`
}
