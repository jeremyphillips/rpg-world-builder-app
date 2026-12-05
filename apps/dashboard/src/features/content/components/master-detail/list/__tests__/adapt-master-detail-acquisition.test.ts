import { describe, expect, it, vi } from 'vitest'

import { familyNavigationItemId, groupNavigationItemId } from '../../../../lib/acquisition'
import { CLASS_FEATURE_MASTER_DETAIL_ITEM_NOUN } from '../../../../classes/lib/class-feature-form-labels'
import { adaptMasterDetailAcquisition } from '../adapt-master-detail-acquisition'

describe('adaptMasterDetailAcquisition', () => {
  it('maps options to dropdown items and applies master-detail defaults', () => {
    const onSelectItem = vi.fn()
    const presentation = adaptMasterDetailAcquisition(
      {
        label: 'Add feature',
        groups: [{ id: 'templates', label: 'Templates' }],
        options: [
          {
            id: 'custom',
            label: 'Custom feature',
            groupId: 'templates',
            availability: { status: 'available' },
          },
        ],
      },
      CLASS_FEATURE_MASTER_DETAIL_ITEM_NOUN,
      onSelectItem,
    )

    expect(presentation.supportingWrap).toBe(true)
    expect(presentation.searchNoun.singular).toBe('feature')
    expect(presentation.items).toEqual([
      expect.objectContaining({ id: 'custom', label: 'Custom feature', groupId: 'templates' }),
    ])
    expect(presentation.groups).toEqual([{ id: 'templates', label: 'Templates' }])
    presentation.onSelectItem('custom')
    expect(onSelectItem).toHaveBeenCalledWith('custom')
  })

  it('omits groups with no visible dropdown rows', () => {
    const presentation = adaptMasterDetailAcquisition(
      {
        label: 'Add',
        groups: [
          { id: 'hidden', label: 'Hidden' },
          { id: 'visible', label: 'Visible' },
        ],
        options: [
          {
            id: 'one',
            label: 'One',
            groupId: 'visible',
            availability: { status: 'available' },
          },
        ],
      },
      CLASS_FEATURE_MASTER_DETAIL_ITEM_NOUN,
      vi.fn(),
    )

    expect(presentation.groups).toEqual([{ id: 'visible', label: 'Visible' }])
  })

  it('preserves disabled family drill-down and unavailable leaf copy', () => {
    const presentation = adaptMasterDetailAcquisition(
      {
        label: 'Add trait',
        groups: [{ id: 'structured', label: 'Structured' }],
        options: [
          {
            kind: 'family',
            familyId: 'breath-weapon',
            label: 'Breath weapon',
            groupId: 'structured',
            availability: { status: 'available' },
            children: [
              {
                id: 'preset:fire',
                label: 'Fire',
                availability: {
                  status: 'unavailable',
                  code: 'occurrence',
                  message: 'Already added',
                },
              },
            ],
          },
          {
            kind: 'navigationGroup',
            navigationGroupId: 'senses',
            label: 'Senses',
            groupId: 'structured',
            availability: { status: 'available' },
            children: [
              {
                id: 'template:darkvision',
                label: 'Darkvision',
                availability: { status: 'available' },
              },
            ],
          },
        ],
      },
      CLASS_FEATURE_MASTER_DETAIL_ITEM_NOUN,
      vi.fn(),
    )

    const family = presentation.items.find(
      (item) => item.kind === 'family' && item.id === familyNavigationItemId('breath-weapon'),
    )
    expect(family).toMatchObject({ kind: 'family', label: 'Breath weapon' })
    expect(family && family.kind === 'family' ? family.children[0] : undefined).toMatchObject({
      disabled: true,
      disabledReason: 'Already added',
    })

    expect(
      presentation.items.some(
        (item) => item.kind === 'family' && item.id === groupNavigationItemId('senses'),
      ),
    ).toBe(true)
  })
})
