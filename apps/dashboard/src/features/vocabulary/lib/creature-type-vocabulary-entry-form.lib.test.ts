import { describe, expect, it } from 'vitest'

import {
  buildCreatureTypeVocabularyEditPatch,
  mapCreatureTypeEntryToSheetValues,
} from './creature-type-vocabulary-entry-form.lib'

const baseline = mapCreatureTypeEntryToSheetValues({
  id: 'dragon',
  label: 'Dragon',
  description: 'Wyrms',
  source: 'system',
  status: 'active',
  usedBy: 0,
  languageAffinities: ['draconic'],
  monsterRecommendations: {
    senseIds: ['darkvision'],
    actionFamilies: [{ definitionId: 'save', familyId: 'breath-weapon' }],
  },
})

describe('buildCreatureTypeVocabularyEditPatch', () => {
  it('omits unchanged recommendation fields and language affinities', () => {
    const patch = buildCreatureTypeVocabularyEditPatch({
      baseline,
      values: baseline,
    })
    expect(patch).toBeNull()
  })

  it('sends explicit clear arrays when a field is cleared from baseline', () => {
    const patch = buildCreatureTypeVocabularyEditPatch({
      baseline,
      values: {
        ...baseline,
        languageAffinities: [],
        monsterRecommendations: {
          ...baseline.monsterRecommendations,
          senseIds: [],
          breathWeaponRecommended: false,
        },
      },
    })

    expect(patch).toEqual({
      languageAffinities: [],
      monsterRecommendations: {
        senseIds: [],
        actionFamilies: [],
      },
    })
  })
})
