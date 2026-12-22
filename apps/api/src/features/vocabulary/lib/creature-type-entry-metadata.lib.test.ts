import { describe, expect, it } from 'vitest'

import {
  mergeSystemEntryMonsterRecommendationsPatch,
  normalizeSystemCreatureTypeMonsterRecommendationsPatch,
} from './creature-type-entry-metadata.lib'

describe('creature type monster recommendations patch helpers', () => {
  it('omits patch keys when submitted values match seed defaults', () => {
    expect(
      normalizeSystemCreatureTypeMonsterRecommendationsPatch('srd-cc-5.2.1', 'dragon', {
        senseIds: ['darkvision', 'blindsight'],
      }),
    ).toEqual({})
  })

  it('stores explicit clears and partial replacements', () => {
    expect(
      normalizeSystemCreatureTypeMonsterRecommendationsPatch('srd-cc-5.2.1', 'dragon', {
        actionFamilies: [],
      }),
    ).toEqual({
      monsterRecommendations: {
        actionFamilies: [],
      },
    })

    expect(
      normalizeSystemCreatureTypeMonsterRecommendationsPatch('srd-cc-5.2.1', 'dragon', {
        senseIds: ['darkvision'],
      }),
    ).toEqual({
      monsterRecommendations: {
        senseIds: ['darkvision'],
      },
    })
  })

  it('merges partial patches without dropping unrelated overridden fields', () => {
    const merged = mergeSystemEntryMonsterRecommendationsPatch(
      'srd-cc-5.2.1',
      'dragon',
      {
        id: 'dragon',
        monsterRecommendations: { actionFamilies: [] },
      },
      { senseIds: ['darkvision'] },
    )

    expect(merged).toEqual({
      id: 'dragon',
      monsterRecommendations: {
        actionFamilies: [],
        senseIds: ['darkvision'],
      },
    })
  })
})
