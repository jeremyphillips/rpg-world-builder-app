import type { MasterDetailAvailabilityPresentation } from '../collection-availability/master-detail-availability.types'

export type MasterDetailAvailabilityRecovery =
  | {
      kind: 'make-available'
      label: string
      onActivate: () => void
    }
  | {
      kind: 'configure-availability'
      label: string
      onActivate: () => void
    }

export type MasterDetailAvailabilityCapabilityUnsupported = {
  kind: 'unsupported'
}

export const MASTER_DETAIL_UNSUPPORTED_AVAILABILITY_CAPABILITY: MasterDetailAvailabilityCapabilityUnsupported =
  { kind: 'unsupported' }

export type MasterDetailAvailabilityCapabilityBoolean = {
  kind: 'boolean'
  presentation: MasterDetailAvailabilityPresentation
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  recovery?: MasterDetailAvailabilityRecovery
}

export type MasterDetailAvailabilityCapabilityAccessSettings = {
  kind: 'access-settings'
  presentation: MasterDetailAvailabilityPresentation
  onOpenSettings: () => void
  recovery?: MasterDetailAvailabilityRecovery
}

export type MasterDetailAvailabilityCapabilityRestricted = {
  kind: 'restricted'
  presentation: MasterDetailAvailabilityPresentation
}

export type MasterDetailAvailabilityCapability =
  | MasterDetailAvailabilityCapabilityUnsupported
  | MasterDetailAvailabilityCapabilityBoolean
  | MasterDetailAvailabilityCapabilityAccessSettings
  | MasterDetailAvailabilityCapabilityRestricted

export function masterDetailAvailabilityCapabilitySupportsMenu(
  capability: MasterDetailAvailabilityCapability,
): capability is
  | MasterDetailAvailabilityCapabilityBoolean
  | MasterDetailAvailabilityCapabilityAccessSettings {
  return capability.kind === 'boolean' || capability.kind === 'access-settings'
}
