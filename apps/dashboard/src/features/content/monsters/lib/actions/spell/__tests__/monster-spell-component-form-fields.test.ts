import { describe, expect, it } from 'vitest'

import { monsterSpellComponentRequirementsField } from '../monster-spell-component-form-fields'

describe('monsterSpellComponentRequirementsField', () => {
  it('binds omittedComponents through an optional disclosure group', () => {
    expect(monsterSpellComponentRequirementsField()).toMatchObject({
      kind: 'group',
      name: 'omittedComponents',
      optionalDisclosure: {
        addLabel: 'Omit components',
        removeLabel: 'Restore components',
      },
    })
    expect(monsterSpellComponentRequirementsField('actions.0.omittedComponents')).toMatchObject({
      name: 'actions.0.omittedComponents',
    })
  })
})
