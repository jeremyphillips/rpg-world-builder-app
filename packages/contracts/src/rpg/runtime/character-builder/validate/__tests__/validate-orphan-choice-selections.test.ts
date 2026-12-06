import { describe, expect, it } from 'vitest'

import { createEmptyCharacterBuilderDraft } from '../../draft/draft'
import { validateOrphanChoiceSelections } from '../validate-choice-sets'

describe('validateOrphanChoiceSelections', () => {
  it('reports stale choice-set keys on finalSubmit', () => {
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: 'srd-cc-5.2.1:fighter', level: 1 },
      choiceSelections: {
        'class:srd-cc-5.2.1:fighter:feature:removed:grant:dead': ['elvish'],
      },
    }

    const issues = validateOrphanChoiceSelections(draft, [])

    expect(issues).toEqual([
      expect.objectContaining({
        code: 'choice_selection_stale',
        path: 'choiceSelections.class:srd-cc-5.2.1:fighter:feature:removed:grant:dead',
      }),
    ])
  })

  it('ignores empty stale keys', () => {
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      choiceSelections: {
        'species:srd-cc-5.2.1:elf:trait:gone:grant:lang': [],
      },
    }

    expect(validateOrphanChoiceSelections(draft, [])).toEqual([])
  })
})
