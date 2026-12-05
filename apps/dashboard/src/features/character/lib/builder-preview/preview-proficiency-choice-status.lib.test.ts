import { describe, expect, it } from 'vitest'

import { createEmptyCharacterBuilderDraft, type ChoiceSet } from '@rpg/contracts'

import { sumProficiencyPreviewRemainingCount } from './preview-proficiency-choice-status.lib'

function proficiencyChoiceSet(overrides: Partial<ChoiceSet> = {}): ChoiceSet {
  return {
    id: 'class:fixture:skills',
    sourceType: 'class',
    sourceId: 'fixture',
    choiceType: 'skillProficiency',
    label: 'Skills',
    min: 2,
    max: 2,
    options: [
      { id: 'a', label: 'A' },
      { id: 'b', label: 'B' },
    ],
    required: true,
    ...overrides,
  }
}

describe('preview-proficiency-choice-status.lib', () => {
  it('sums status remaining counts for required proficiency sets only', () => {
    const requiredSkill = proficiencyChoiceSet()
    const optionalLanguage = proficiencyChoiceSet({
      id: 'ruleset:fixture:lang',
      choiceType: 'language',
      completion: 'optional',
      min: 0,
      max: 1,
      options: [{ id: 'elvish', label: 'Elvish' }],
    })
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      choiceSelections: { [requiredSkill.id]: ['a'] },
    }

    expect(
      sumProficiencyPreviewRemainingCount(
        [requiredSkill, optionalLanguage],
        draft,
        'skillProficiency',
      ),
    ).toBe(1)
    expect(
      sumProficiencyPreviewRemainingCount([requiredSkill, optionalLanguage], draft, 'language'),
    ).toBe(0)
  })

  it('counts stale ids as remaining quota until valid selections satisfy min', () => {
    const skill = proficiencyChoiceSet()
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      choiceSelections: { [skill.id]: ['a', 'stale-id'] },
    }

    expect(sumProficiencyPreviewRemainingCount([skill], draft, 'skillProficiency')).toBe(1)
  })

  it('does not treat pool_relaxed empty pools as remaining skill quota', () => {
    const skill = proficiencyChoiceSet({
      completion: 'pool_relaxed',
      options: [],
    })
    const draft = createEmptyCharacterBuilderDraft()

    expect(sumProficiencyPreviewRemainingCount([skill], draft, 'skillProficiency')).toBe(0)
  })
})
