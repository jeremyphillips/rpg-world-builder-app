import { describe, expect, it } from 'vitest'
import type { ChoiceSet } from '@rpg/contracts'

import {
  formatSpellSelectionCounter,
  isSpellChoiceSetFull,
  SPELLS_CHOOSE_CLASS_PROMPT_DESCRIPTION,
  SPELLS_CHOOSE_CLASS_PROMPT_HEADING,
} from './spells-step.lib'

const spellChoiceSetFixture: ChoiceSet = {
  id: 'fixture-spells',
  sourceType: 'class',
  sourceId: 'fixture-class',
  choiceType: 'spell',
  label: 'Spells',
  required: true,
  min: 0,
  max: 2,
  completion: 'strict',
  options: [
    { id: 'a', label: 'Spell A' },
    { id: 'b', label: 'Spell B' },
  ],
}

describe('spells-step.lib', () => {
  it('formats selection counters and full state', () => {
    expect(formatSpellSelectionCounter(2, 3)).toBe('Selected: 2 / 3')
    expect(isSpellChoiceSetFull(spellChoiceSetFixture, ['a', 'b'])).toBe(true)
  })

  it('reuses shared spells choose-class prompt copy', () => {
    expect(SPELLS_CHOOSE_CLASS_PROMPT_HEADING).toBe('Choose a class to see spell options.')
    expect(SPELLS_CHOOSE_CLASS_PROMPT_DESCRIPTION).toBe(
      'Your class determines whether you can cast spells and which spells are available.',
    )
  })
})
