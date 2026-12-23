import { describe, expect, it } from 'vitest'

import type { ChoiceSet } from '../../choice-set'
import { applyChoiceSetCompletenessPolicy } from '../apply-choice-set-completeness-policy'

const featChoiceSet: ChoiceSet = {
  id: 'species:human:trait:versatile:grant:origin-feat',
  sourceType: 'species',
  sourceId: 'srd-cc-5.2.1:human',
  choiceType: 'feat',
  required: false,
  min: 1,
  max: 1,
  label: 'Origin Feat',
  options: [],
}

describe('applyChoiceSetCompletenessPolicy', () => {
  it('marks feat choice sets required only for full completeness', () => {
    expect(applyChoiceSetCompletenessPolicy([featChoiceSet], 'quickNpc')[0]?.required).toBe(false)
    expect(applyChoiceSetCompletenessPolicy([featChoiceSet], 'full')[0]?.required).toBe(true)
  })
})
