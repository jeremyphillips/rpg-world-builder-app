import { describe, expect, it } from 'vitest'

import type { EmbeddedMasterDetailRow } from '../../embedded/build-embedded-master-detail-rows'
import { buildMasterDetailAvailabilityPresentation } from '../../collection-availability/master-detail-availability.types'
import { assignMasterDetailSectionLabels } from '../assign-master-detail-section-labels'

function sampleRow(id: string, sectionId?: string): EmbeddedMasterDetailRow {
  return {
    fieldId: `field-${id}`,
    formIndex: 0,
    item: {
      id,
      title: id,
      meta: {
        provenance: 'homebrew',
        persistence: 'persisted',
        captionContentKey: 'monster-actions',
        captionFacts: { kind: 'custom' },
        ...(sectionId ? { sectionId } : {}),
      },
      deletable: true,
      issueCount: 0,
      hasError: false,
    },
    availability: buildMasterDetailAvailabilityPresentation(id, true),
  }
}

describe('assignMasterDetailSectionLabels', () => {
  it('returns rows unchanged when groups are omitted', () => {
    const rows = [sampleRow('a')]
    expect(assignMasterDetailSectionLabels(rows, undefined)).toBe(rows)
  })

  it('strips section ids when only one group is configured', () => {
    const [labeled] = assignMasterDetailSectionLabels(
      [sampleRow('a', 'reactions')],
      [{ id: 'reactions', title: 'Reactions', items: [{ id: 'a' }] }],
    )
    expect(labeled?.item.meta?.sectionId).toBeUndefined()
  })

  it('assigns section ids for multi-group panels', () => {
    const [labeled] = assignMasterDetailSectionLabels(
      [sampleRow('parry', 'actions')],
      [
        { id: 'actions', title: 'Actions', items: [] },
        { id: 'reactions', title: 'Reactions', items: [{ id: 'parry' }] },
      ],
    )
    expect(labeled?.item.meta).toMatchObject({
      sectionId: 'reactions',
    })
  })

  it('still assigns reaction section when the actions group is empty', () => {
    const rows = assignMasterDetailSectionLabels(
      [sampleRow('shield-bash')],
      [
        { id: 'actions', title: 'Actions', items: [] },
        { id: 'bonusActions', title: 'Bonus Actions', items: [] },
        { id: 'reactions', title: 'Reactions', items: [{ id: 'shield-bash' }] },
        { id: 'legendaryActions', title: 'Legendary Actions', items: [] },
      ],
    )
    expect(rows[0]?.item.meta?.sectionId).toBe('reactions')
  })

  it('keeps configured groups with no items so empty sections still apply', () => {
    const [labeled] = assignMasterDetailSectionLabels(
      [sampleRow('shield')],
      [
        { id: 'actions', title: 'Actions', items: [] },
        { id: 'bonusActions', title: 'Bonus Actions', items: [] },
        { id: 'reactions', title: 'Reactions', items: [{ id: 'shield' }] },
        { id: 'legendaryActions', title: 'Legendary Actions', items: [] },
      ],
    )
    expect(labeled?.item.meta?.sectionId).toBe('reactions')
  })
})
