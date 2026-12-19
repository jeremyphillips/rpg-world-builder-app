import { describe, expect, it, vi } from 'vitest'

import { buildMasterDetailAvailabilityPresentation } from '../../../lib/master-detail/collection-availability/master-detail-availability.types'
import { buildSubclassSelectedIdentity } from './subclass-master-detail.lib'

describe('buildSubclassSelectedIdentity', () => {
  it('returns undefined when required selection state is missing', () => {
    expect(
      buildSubclassSelectedIdentity({
        selectedId: null,
        selectedValues: null,
        selectedListItem: undefined,
        selectedEntity: undefined,
        selectedAvailability: undefined,
        modifiedIds: new Set(),
        availabilityControl: null,
      }),
    ).toBeUndefined()
  })

  it('builds identity with access-settings capability', () => {
    const openAccessDialog = vi.fn()
    const availabilityControl = {
      getCampaignAccessRowValues: () => ({
        available: true,
        visibilityMode: 'all_players',
        participantIds: [],
      }),
      makeAvailable: vi.fn(),
      openAccessDialog,
      openAccessDialogForEnable: vi.fn(),
    }

    const identity = buildSubclassSelectedIdentity({
      selectedId: 'sub_a',
      selectedValues: { name: 'Champion', features: [] },
      selectedListItem: {
        id: 'sub_a',
        name: 'Champion',
        catalogLayer: 'system',
        classId: 'class_fighter',
      },
      selectedEntity: undefined,
      selectedAvailability: buildMasterDetailAvailabilityPresentation('sub_a', true),
      modifiedIds: new Set(['sub_a']),
      availabilityControl,
    })

    expect(identity).toMatchObject({
      title: 'Champion',
      meta: { provenance: 'system', persistence: 'persisted' },
      deletable: false,
      availabilityCapability: { kind: 'access-settings' },
    })
    if (identity?.availabilityCapability.kind === 'access-settings') {
      identity.availabilityCapability.onOpenSettings()
    }
    expect(openAccessDialog).toHaveBeenCalledOnce()
  })

  it('adds recovery when the row is unavailable', () => {
    const makeAvailable = vi.fn()
    const identity = buildSubclassSelectedIdentity({
      selectedId: 'sub_a',
      selectedValues: { name: 'Champion', features: [] },
      selectedListItem: {
        id: 'sub_a',
        name: 'Champion',
        catalogLayer: 'system',
        classId: 'class_fighter',
      },
      selectedEntity: undefined,
      selectedAvailability: buildMasterDetailAvailabilityPresentation('sub_a', false),
      modifiedIds: new Set(),
      availabilityControl: {
        getCampaignAccessRowValues: () => ({
          available: false,
          visibilityMode: 'all_players',
          participantIds: [],
        }),
        makeAvailable,
        openAccessDialog: vi.fn(),
        openAccessDialogForEnable: vi.fn(),
      },
    })

    expect(identity?.availabilityCapability).toMatchObject({
      kind: 'access-settings',
      recovery: { kind: 'make-available', label: 'Make available' },
    })
  })
})
