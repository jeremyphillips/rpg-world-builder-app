import { describe, expect, it } from 'vitest'

import { TRAIT_MASTER_DETAIL_ITEM_NOUN } from '../../../../species/lib/species-trait-form-labels'
import { createSpeciesTraitRowTitleConfig } from '../../../../species/lib/species-trait-row-title'
import { projectMasterDetailCaption } from '../../metadata/master-detail-item-meta'
import { resolveEmbeddedListDisplay } from '../resolve-embedded-list-display'

describe('resolveEmbeddedListDisplay caption dispatch', () => {
  const rowTitle = createSpeciesTraitRowTitleConfig()

  it('projects trait kind captions from contentKey dispatch', () => {
    const display = resolveEmbeddedListDisplay({
      rowTitle,
      mapCtx: {
        field: { id: 't0' },
        index: 0,
        row: { id: 't1', kind: 'custom', name: 'Darkvision', grants: [] },
        entityCatalogLayer: 'system',
        getRowIssueCount: () => 0,
      },
      rows: [{ id: 't1', kind: 'custom', name: 'Darkvision', grants: [] }],
      itemNoun: TRAIT_MASTER_DETAIL_ITEM_NOUN,
      lastAddedFieldId: null,
    })

    expect(display.captionFacts).toEqual({ kind: 'custom', classificationLabel: 'Custom' })
    expect(display.captionContentKey).toBe('species-traits')
    expect(display.title).toBe('Darkvision')

    const projected = projectMasterDetailCaption({
      provenance: 'system',
      persistence: 'persisted',
      captionContentKey: display.captionContentKey,
      captionFacts: display.captionFacts,
    })
    expect(projected.listCaption).toBe('Custom')
  })
})
