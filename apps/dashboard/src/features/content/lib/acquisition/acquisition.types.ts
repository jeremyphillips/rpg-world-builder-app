/**
 * Supporting description for an acquisition row.
 * `ready.text` is plain authored or vocabulary prose (no decode).
 * `unresolved.message` may hold validation message transport or plain English until
 * `toAcquisitionDropdownItem` decodes it for UI.
 */
export type AcquisitionDescription =
  | { status: 'ready'; text: string }
  | { status: 'unresolved'; message: string }

export type AcquisitionUnavailableCode = 'occurrence' | 'prerequisite' | 'readiness'

export type AcquisitionUnavailable = {
  status: 'unavailable'
  code: AcquisitionUnavailableCode
  /**
   * Unavailability copy as validation message transport (`defineMessage()` output) or plain
   * English. Only `toAcquisitionDropdownItem` emits display text to UI primitives.
   */
  message: string
}

export type AcquisitionAvailability = { status: 'available' } | AcquisitionUnavailable

export type AcquisitionOption = {
  id: string
  label: string
  /** Visible title when the row appears outside its preset family (search, zero-preset root). */
  externalLabel?: string
  description?: AcquisitionDescription
  availability: AcquisitionAvailability
  groupId?: string
  classification?: string
  searchTerms?: readonly string[]
  aliases?: readonly string[]
  search?: { includeSupporting?: boolean }
}

export type AcquisitionFamilyOption = {
  kind: 'family'
  familyId: string
  label: string
  groupId: string
  availability: AcquisitionAvailability
  children: AcquisitionOption[]
}

export type AcquisitionNavigationGroupOption = {
  kind: 'navigationGroup'
  navigationGroupId: string
  label: string
  groupId: string
  availability: AcquisitionAvailability
  children: AcquisitionOption[]
}

export type AcquisitionLeafOption = AcquisitionOption

export type AcquisitionMenuOption =
  | AcquisitionLeafOption
  | AcquisitionFamilyOption
  | AcquisitionNavigationGroupOption

export type AcquisitionMenuGroup = {
  id: string
  label: string
}

/** Domain acquisition menu payload — presentation adapts at master-detail list boundaries. */
export type AcquisitionMenuDescriptor = {
  label: string
  groups: readonly AcquisitionMenuGroup[]
  options: readonly AcquisitionMenuOption[]
}

export function isAcquisitionFamilyOption(
  option: AcquisitionMenuOption,
): option is AcquisitionFamilyOption {
  return 'kind' in option && option.kind === 'family'
}

export function isAcquisitionNavigationGroupOption(
  option: AcquisitionMenuOption,
): option is AcquisitionNavigationGroupOption {
  return 'kind' in option && option.kind === 'navigationGroup'
}

export type AcquisitionAvailabilityFacts = {
  occurrence?: { message: string; code?: AcquisitionUnavailableCode }
  prerequisite?: { message: string; code?: AcquisitionUnavailableCode }
  readiness?: { message: string; code?: AcquisitionUnavailableCode }
}
