import type { OptionalDisclosureConfig } from '../../field-config'
import type { FieldPresenceWritePort } from './field-presence-write-port.types'
import type { LeafFieldPresenceOpenPolicy } from './use-leaf-field-presence-chrome.client'

/** Binder-owned optional disclosure inputs passed into production fieldRenderers. */
export type LeafOptionalDisclosureBinding = {
  writePort: FieldPresenceWritePort
  disclosure: OptionalDisclosureConfig
  namePrefix?: string
  fullName: string
  openPolicy: LeafFieldPresenceOpenPolicy
  seedWhenOpening: boolean
}
