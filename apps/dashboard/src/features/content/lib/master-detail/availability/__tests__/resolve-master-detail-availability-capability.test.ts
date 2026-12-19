import { describe, expect, it, vi } from 'vitest'

import { buildMasterDetailAvailabilityPresentation } from '../../collection-availability/master-detail-availability.types'
import {
  resolveEmbeddedMasterDetailAvailabilityCapability,
  resolveNestedResourceAvailabilityCapability,
} from '../resolve-master-detail-availability-capability'

describe('resolveEmbeddedMasterDetailAvailabilityCapability', () => {
  const presentation = buildMasterDetailAvailabilityPresentation('row-1', true)

  it('returns unsupported without access registration', () => {
    expect(
      resolveEmbeddedMasterDetailAvailabilityCapability({
        usesSpecializedAccessDialog: false,
        openAccessDialog: vi.fn(),
        getValues: vi.fn(() => ({})) as never,
        setValue: vi.fn(),
      }),
    ).toEqual({ kind: 'unsupported' })
  })

  it('returns boolean for simple availability rows', () => {
    const setValue = vi.fn()
    const capability = resolveEmbeddedMasterDetailAvailabilityCapability({
      access: { kind: 'availability', fieldName: 'available' },
      presentation,
      namePrefix: 'actions.0',
      usesSpecializedAccessDialog: false,
      openAccessDialog: vi.fn(),
      getValues: vi.fn((path: string) =>
        path === 'actions.0.available' ? false : undefined,
      ) as never,
      setValue,
    })

    expect(capability).toMatchObject({ kind: 'boolean', checked: false })
    if (capability.kind === 'boolean') {
      capability.onCheckedChange(true)
    }
    expect(setValue).toHaveBeenCalledWith('actions.0.available', undefined, expect.any(Object))
  })

  it('returns access-settings when specialized dialogs are registered for the row', () => {
    const onOpen = vi.fn()
    const capability = resolveEmbeddedMasterDetailAvailabilityCapability({
      access: { kind: 'availability', fieldName: 'available' },
      presentation,
      namePrefix: 'features.0',
      usesSpecializedAccessDialog: true,
      openAccessDialog: onOpen,
      getValues: vi.fn(() => ({})) as never,
      setValue: vi.fn(),
    })

    expect(capability.kind).toBe('access-settings')
    if (capability.kind === 'access-settings') {
      capability.onOpenSettings()
      expect(onOpen).toHaveBeenCalledOnce()
    }
  })
})

describe('resolveNestedResourceAvailabilityCapability', () => {
  it('requires presentation and opener', () => {
    expect(resolveNestedResourceAvailabilityCapability({})).toEqual({ kind: 'unsupported' })
  })

  it('adds recovery for unavailable nested rows with campaign access values', () => {
    const presentation = buildMasterDetailAvailabilityPresentation('sub-1', false)
    const onMakeAvailable = vi.fn()
    const capability = resolveNestedResourceAvailabilityCapability({
      presentation,
      openAccessDialog: vi.fn(),
      parentAccess: {
        available: true,
        visibilityMode: 'all_players',
        participantIds: [],
        unavailableParticipantIds: [],
        effectiveAudience: 'all_players',
      },
      getRowValues: () => ({
        available: false,
        visibilityMode: 'all_players',
        participantIds: [],
      }),
      onMakeAvailable,
    })

    expect(capability).toMatchObject({
      kind: 'access-settings',
      recovery: { kind: 'make-available', label: 'Make available' },
    })
  })
})
