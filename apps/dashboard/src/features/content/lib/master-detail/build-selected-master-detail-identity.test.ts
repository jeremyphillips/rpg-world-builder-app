import { describe, expect, it } from 'vitest'

import { buildSelectedMasterDetailIdentity } from './build-selected-master-detail-identity'
import { defineMasterDetailItemNoun } from './master-detail-item-noun'

const itemNoun = defineMasterDetailItemNoun({
  label: 'Trait',
  singular: 'Trait',
  plural: 'Traits',
})

describe('buildSelectedMasterDetailIdentity', () => {
  it('attaches acquisition initialEdit only for a newly added empty authored row', () => {
    const identity = buildSelectedMasterDetailIdentity({
      selectedRow: {
        fieldId: 'field-1',
        item: { title: 'Trait 1', meta: {} },
      } as never,
      row: { id: 'new', kind: 'custom', name: '' },
      listDisplay: {
        title: 'Trait 1',
        pipelineTitle: true,
        resolution: {
          displayTitle: 'Trait 1',
          inlineTitle: {
            field: 'name',
            mode: 'authored',
            fallback: 'Trait 1',
            placeholder: 'Trait 1',
          },
        },
      },
      issueCount: 0,
      headerIssues: [],
      lastAddedFieldId: 'field-1',
    })

    expect(identity.inlineTitle).toMatchObject({ initialEdit: true })
    expect(identity.acquisitionAwaitingTitleResolution).toBe(true)
  })

  it('omits initialEdit when acquisition was for another row', () => {
    const identity = buildSelectedMasterDetailIdentity({
      selectedRow: {
        fieldId: 'field-1',
        item: { title: 'Trait 1', meta: {} },
      } as never,
      row: { id: 'new', kind: 'custom', name: '' },
      listDisplay: {
        title: 'Trait 1',
        pipelineTitle: true,
        resolution: {
          displayTitle: 'Trait 1',
          inlineTitle: {
            field: 'name',
            mode: 'authored',
            fallback: 'Trait 1',
            placeholder: 'Trait 1',
          },
        },
      },
      issueCount: 0,
      headerIssues: [],
      lastAddedFieldId: 'other',
    })

    expect(identity.inlineTitle?.initialEdit).toBeFalsy()
  })
})
