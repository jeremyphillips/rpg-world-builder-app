import { describe, expect, it } from 'vitest'

import { projectMasterDetailCaption } from '../../../../lib/master-detail/metadata/master-detail-item-meta'
import { resolveMonsterDefinedFormCaptionFacts } from '../monster-defined-form-list-meta'
import type { MonsterDefinedFormDraft } from '../monster-forms-form-values'

function listCaption(forms: undefined, form: MonsterDefinedFormDraft): string {
  const facts = resolveMonsterDefinedFormCaptionFacts(forms, form)
  return projectMasterDetailCaption({
    provenance: 'system',
    persistence: 'persisted',
    captionContentKey: 'monster-defined-forms',
    captionFacts: facts,
  }).listCaption
}

describe('resolveMonsterDefinedFormCaptionFacts size overrides', () => {
  it('omits sizes from the list summary when overrides are empty', () => {
    const form: MonsterDefinedFormDraft = {
      id: 'wolf',
      name: 'Wolf',
      overrides: {},
    }
    expect(listCaption(undefined, form)).toBe('')
  })

  it('shows formatted sizes when overrides.sizes is authored', () => {
    const form: MonsterDefinedFormDraft = {
      id: 'bear',
      name: 'Bear',
      overrides: { sizes: ['large', 'huge'] },
    }
    expect(listCaption(undefined, form)).toBe('Huge or Large')
  })
})
