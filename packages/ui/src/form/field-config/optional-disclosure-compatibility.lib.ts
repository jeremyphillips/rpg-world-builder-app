/**
 * Authoritative optional-disclosure **compatibility** declaration (Phase 6 §14.4).
 * Colocated with field-type registration (`field-config/` + `fieldRenderers`).
 *
 * Types, dev asserts, and `FieldRenderer` dispatch allowlisting read this module only.
 * Not a lifecycle registry — seed/clear/empty UI stay with binders and adapters.
 */
export const OPTIONAL_DISCLOSURE_COMPATIBLE_FIELD_KINDS = [
  'text',
  'textSuggestions',
  'textarea',
  'richtext',
  'select',
  'combobox',
  'number',
  'rollValue',
  'joinedPair',
] as const

export type OptionalDisclosureCompatibleFieldKind =
  (typeof OPTIONAL_DISCLOSURE_COMPATIBLE_FIELD_KINDS)[number]

/** @deprecated Prefer `OPTIONAL_DISCLOSURE_COMPATIBLE_FIELD_KINDS`. */
export const OPTIONAL_DISCLOSURE_FIELD_KINDS = OPTIONAL_DISCLOSURE_COMPATIBLE_FIELD_KINDS

/** @deprecated Prefer `OptionalDisclosureCompatibleFieldKind`. */
export type OptionalDisclosureFieldKind = OptionalDisclosureCompatibleFieldKind

const compatibleKindSet = new Set<string>(OPTIONAL_DISCLOSURE_COMPATIBLE_FIELD_KINDS)

export function fieldKindIsOptionalDisclosureCompatible(
  type: string,
): type is OptionalDisclosureCompatibleFieldKind {
  return compatibleKindSet.has(type)
}

/** Minimal field shape for compatibility probes (avoids importing the full `FieldConfig` union). */
export type OptionalDisclosureCompatibilityField = {
  type: string
  control?: string
  optionalDisclosure?: unknown
}

function numberFieldSupportsOptionalDisclosure(
  field: OptionalDisclosureCompatibilityField,
): boolean {
  return field.control === 'stepper'
}

/** Whether a leaf config may carry `optionalDisclosure` (types + dispatch). */
export function fieldConfigSupportsOptionalDisclosure(
  field: OptionalDisclosureCompatibilityField,
): boolean {
  if (!fieldKindIsOptionalDisclosureCompatible(field.type)) return false
  if (field.type === 'number') return numberFieldSupportsOptionalDisclosure(field)
  return true
}

/** Dispatch gate: route to optional-disclosure binder/presence path when true. */
export function fieldConfigUsesOptionalDisclosureLeafPath(
  field: OptionalDisclosureCompatibilityField,
): boolean {
  if (!field.optionalDisclosure) return false
  return fieldConfigSupportsOptionalDisclosure(field)
}

export function formatOptionalDisclosureCompatibleKinds(): string {
  return `${OPTIONAL_DISCLOSURE_COMPATIBLE_FIELD_KINDS.join(', ')} (number requires control: 'stepper')`
}
