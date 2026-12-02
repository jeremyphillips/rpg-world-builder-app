import { describe, expect, it } from 'vitest'

import type { EmbeddedMasterDetailRow } from './build-embedded-master-detail-rows'
import { buildMasterDetailAvailabilityPresentation } from './master-detail-availability.types'
import { assignMasterDetailSectionLabels } from './assign-master-detail-section-labels'

function sampleRow(id: string, sectionId?: string, sectionLabel?: string): EmbeddedMasterDetailRow {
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
        ...(sectionLabel ? { sectionLabel } : {}),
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
      [sampleRow('a', 'reactions', 'Reactions')],
      [{ id: 'reactions', title: 'Reactions', items: [{ id: 'a' }] }],
    )
    expect(labeled?.item.meta?.sectionId).toBeUndefined()
    expect(labeled?.item.meta?.sectionLabel).toBeUndefined()
  })

  it('assigns section ids for multi-group panels and strips stale labels', () => {
    const [labeled] = assignMasterDetailSectionLabels(
      [sampleRow('parry', 'actions', 'Actions')],
      [
        { id: 'actions', title: 'Actions', items: [] },
        { id: 'reactions', title: 'Reactions', items: [{ id: 'parry' }] },
      ],
    )
    expect(labeled?.item.meta).toMatchObject({
      sectionId: 'reactions',
    })
    expect(labeled?.item.meta?.sectionLabel).toBeUndefined()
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
