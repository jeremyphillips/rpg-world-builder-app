/**
 * Phase 6 optional disclosure ownership contract (plan §14.2–14.3).
 *
 * Field composition (`Field.Root` / `FieldLayout` / `FieldGroup`) is the **only** anatomy
 * owner. Family binders own RHF registration, validation triggers, and value writes.
 * Presence lifecycle owns collapsed vs open chrome and **requests** seed/clear/unregister
 * through binder-facing APIs — never parallel controllers or validation.
 * Control adapters render interactive nodes only and must not read `optionalDisclosure`.
 *
 * Runtime order: composition → binder → presence → control adapter.
 *
 * Deeper reference: [optional-disclosure-ownership.md](../../docs/forms/optional-disclosure-ownership.md)
 */

/** Canonical ownership lanes for optional disclosure (documentation + static checks). */
export const OPTIONAL_DISCLOSURE_OWNERS = [
  'field-composition',
  'family-binder',
  'presence-lifecycle',
  'control-adapter',
] as const

export type OptionalDisclosureOwner = (typeof OPTIONAL_DISCLOSURE_OWNERS)[number]

/**
 * Binding × presence lifecycle rows from plan §14.3.
 * Tests and later shared helpers should align behavior to these rows — presence never
 * expands into binder responsibilities.
 */
export const OPTIONAL_DISCLOSURE_BINDING_LIFECYCLE_CONTRACT = [
  {
    event: 'collapsed-control-unmounted',
    owner: 'family-binder+field-composition',
    presenceMay: 'Show collapsed affordance; omit control region content',
    presenceMustNot: 'Keep a shadow controller just in case',
  },
  {
    event: 'seed-before-mount',
    owner: 'family-binder-write-path',
    presenceMay: 'Call binder seed/open APIs so value exists before adapter mounts',
    presenceMustNot: 'setValue or useController of its own outside binder path',
  },
  {
    event: 'clear-remove',
    owner: 'family-binder-clear-unregister',
    presenceMay: 'Trigger clear through binder; then collapse',
    presenceMustNot: 'Invent control-specific clear tokens',
  },
  {
    event: 'unregister',
    owner: 'family-binder-shouldUnregister',
    presenceMay: 'Request unregister via binder after clear when policy says so',
    presenceMustNot: 'Bypass binder unregister policy',
  },
  {
    event: 'reset-default-hydration',
    owner: 'family-binder+form-defaults',
    presenceMay: 'Re-derive open/populated from binder values after reset',
    presenceMustNot: 'Cache a parallel draft that survives reset',
  },
  {
    event: 'dirty-touched-validate',
    owner: 'family-binder+validation-ownership',
    presenceMay: 'Rely on binder writes so dirty/touched stay consistent',
    presenceMustNot: 'Call validate or mark fields independently',
  },
  {
    event: 'multi-path-group-owned-paths',
    owner: 'family-binder+group-config',
    presenceMay: 'Pass path lists from config into binder clears',
    presenceMustNot: 'Own a second map of paths',
  },
  {
    event: 'cancelled-removal-add-gates-disabled',
    owner: 'presence-chrome+config-gates',
    presenceMay: 'Honor gates; abort clear without writing',
    presenceMustNot: 'Partially clear binder state on cancel',
  },
] as const

export type OptionalDisclosureBindingLifecycleRow =
  (typeof OPTIONAL_DISCLOSURE_BINDING_LIFECYCLE_CONTRACT)[number]

/**
 * Binder-facing write surface presence may call (existing RHF helpers today).
 * Presence must not import control adapters or dispatch on `field.type` for binding.
 */
export type OptionalDisclosureBinderWriteSurface = 'setValue' | 'unregister' | 'controller-onChange'

/**
 * Documents that presence participates **inside** canonical regions (`OptionalFieldDisclosure`,
 * group `FieldGroup` legend/body) rather than wrapping a second `FormField` / `FieldLayout`.
 */
export type OptionalDisclosureCompositionParticipation = {
  leaf: 'field-root-regions'
  group: 'fieldset-legend-body'
}

export const OPTIONAL_DISCLOSURE_COMPOSITION_PARTICIPATION = {
  leaf: 'field-root-regions',
  group: 'fieldset-legend-body',
} as const satisfies OptionalDisclosureCompositionParticipation
