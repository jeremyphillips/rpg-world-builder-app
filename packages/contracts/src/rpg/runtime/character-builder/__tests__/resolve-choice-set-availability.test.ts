import { describe, expect, it } from 'vitest'

import type { ChoiceSet } from '../choice-set'
import { resolveChoiceSetAvailability } from '../resolve-choice-set-availability'
import { resolveChoiceSetStatus } from '../resolution/choice-set-status'

const spellChoiceSet = {
  id: 'class:srd-cc-5.2.1:druid:spells',
  sourceType: 'class',
  sourceId: 'srd-cc-5.2.1:druid',
  choiceType: 'spell',
  label: 'Circle Spells',
  min: 2,
  max: 2,
  required: true,
  completion: 'strict',
  options: [
    { id: 'moonbeam', label: 'Moonbeam' },
    { id: 'entangle', label: 'Entangle' },
  ],
} as const satisfies ChoiceSet

describe('resolveChoiceSetAvailability', () => {
  it('reports enough when the pool satisfies authored min', () => {
    expect(resolveChoiceSetAvailability(spellChoiceSet).availability).toBe('enough')
  })

  it('relaxes effective min only for pool_relaxed completion', () => {
    const optionalChoiceSet: ChoiceSet = {
      ...spellChoiceSet,
      completion: 'optional',
    }
    expect(resolveChoiceSetAvailability(optionalChoiceSet).effectiveRequiredCount).toBe(0)

    const relaxed: ChoiceSet = {
      ...spellChoiceSet,
      options: [{ id: 'moonbeam', label: 'Moonbeam' }],
      completion: 'pool_relaxed',
    }
    expect(resolveChoiceSetAvailability(relaxed).effectiveRequiredCount).toBe(1)
    expect(resolveChoiceSetStatus(relaxed, []).blocking).toBe(true)

    const emptyRelaxed: ChoiceSet = {
      ...spellChoiceSet,
      options: [],
      completion: 'pool_relaxed',
    }
    expect(resolveChoiceSetStatus(emptyRelaxed, []).blocking).toBe(false)
    expect(resolveChoiceSetStatus(emptyRelaxed, []).relaxedBecause).toBe('empty_pool')
  })
})
