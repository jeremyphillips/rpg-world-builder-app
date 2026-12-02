import { describe, expect, it } from 'vitest'

import { projectMasterDetailCaptionFacts } from '../../../lib/master-detail/project-master-detail-caption-facts'
import { resolveMonsterDefinedFormCaptionFacts } from './monster-defined-form-list-meta'
import type { MonsterDefinedFormDraft } from './monster-forms-form-values'

function listCaption(
  forms: undefined,
  form: MonsterDefinedFormDraft,
): ReturnType<typeof projectMasterDetailCaptionFacts> {
  return projectMasterDetailCaptionFacts(
    'monster-defined-forms',
    resolveMonsterDefinedFormCaptionFacts(forms, form),
  )
}

describe('resolveMonsterDefinedFormCaptionFacts size overrides', () => {
  it('omits sizes from the list summary when overrides are empty', () => {
    const form: MonsterDefinedFormDraft = {
      id: 'wolf',
      name: 'Wolf',
      overrides: {},
    }
    expect(listCaption(undefined, form)).toEqual({})
  })

  it('shows formatted sizes when overrides.sizes is authored', () => {
    const form: MonsterDefinedFormDraft = {
      id: 'bear',
      name: 'Bear',
      overrides: { sizes: ['large', 'huge'] },
    }
    expect(listCaption(undefined, form)).toEqual({
      summary: 'Huge or Large',
    })
  })
})
