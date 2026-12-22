import { describe, expect, it } from 'vitest'

import {
  MASTER_DETAIL_UNSUPPORTED_AVAILABILITY_CAPABILITY,
  masterDetailAvailabilityCapabilitySupportsMenu,
  type MasterDetailAvailabilityCapability,
} from '../master-detail-availability-capability.types'

type Expect<T extends true> = T

type _UnsupportedIsClosed = Expect<
  MasterDetailAvailabilityCapability extends { kind: 'unsupported' } ? false : true
>

type _BooleanHasNoSettingsOpener = Expect<
  Extract<MasterDetailAvailabilityCapability, { kind: 'boolean' }> extends {
    onOpenSettings: unknown
  }
    ? false
    : true
>

type _RestrictedHasNoMenuWrites = Expect<
  Extract<MasterDetailAvailabilityCapability, { kind: 'restricted' }> extends {
    onCheckedChange: unknown
  }
    ? false
    : true
>

type _UnsupportedHasNoPresentation = Expect<
  Extract<MasterDetailAvailabilityCapability, { kind: 'unsupported' }> extends {
    presentation: unknown
  }
    ? false
    : true
>

describe('MasterDetailAvailabilityCapability invariants', () => {
  it('does not expose menu wiring on unsupported rows', () => {
    expect(
      masterDetailAvailabilityCapabilitySupportsMenu(
        MASTER_DETAIL_UNSUPPORTED_AVAILABILITY_CAPABILITY,
      ),
    ).toBe(false)
  })

  it('exposes menu wiring only for boolean and access-settings', () => {
    const boolean: MasterDetailAvailabilityCapability = {
      kind: 'boolean',
      presentation: { rowId: 'a', isAvailable: true, statusLabel: 'Available' },
      checked: true,
      onCheckedChange: () => undefined,
    }
    const settings: MasterDetailAvailabilityCapability = {
      kind: 'access-settings',
      presentation: { rowId: 'a', isAvailable: true, statusLabel: 'Available' },
      onOpenSettings: () => undefined,
    }
    expect(masterDetailAvailabilityCapabilitySupportsMenu(boolean)).toBe(true)
    expect(masterDetailAvailabilityCapabilitySupportsMenu(settings)).toBe(true)
    expect(
      masterDetailAvailabilityCapabilitySupportsMenu({
        kind: 'restricted',
        presentation: settings.presentation,
      }),
    ).toBe(false)
  })
})

export type {
  _BooleanHasNoSettingsOpener,
  _RestrictedHasNoMenuWrites,
  _UnsupportedHasNoPresentation,
  _UnsupportedIsClosed,
}
