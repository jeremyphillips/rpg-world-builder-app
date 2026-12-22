import { describe, expect, it } from 'vitest'

import {
  CREATURE_TYPE_CREATE_HEADLINE,
  CREATURE_TYPE_CONCURRENT_SAVE_MESSAGE,
} from '@/features/vocabulary/lib/creature-type-vocabulary-entry-form.lib'

import {
  buildCreatureTypeMonsterRecommendationFields,
  type CreatureTypeVocabularySheetFieldCtx,
} from './creature-type-vocabulary-entry-sheet-fields.lib'

const baseCreatureTypeCtx: Omit<CreatureTypeVocabularySheetFieldCtx, 'currentValues'> = {
  languageOptions: [],
  sizeOptions: [],
  senseOptions: [],
  skillOptions: [],
  senseLoading: false,
  senseError: false,
  skillLoading: false,
  skillError: false,
  sizeLoading: false,
  sizeError: false,
  breathWeaponEligible: true,
  isSystemEntry: true,
  seedDefaultsAvailable: true,
  seedDefaultsLoading: false,
  seedDefaultsError: false,
  commandsRef: { current: undefined },
  commandsGeneration: 0,
  seedSnapshot: null,
}

describe('creature type vocabulary sheet copy', () => {
  it('uses plan create title and concurrent save strings', () => {
    expect(CREATURE_TYPE_CREATE_HEADLINE).toBe('New creature type')
    expect(CREATURE_TYPE_CONCURRENT_SAVE_MESSAGE).toContain('Someone else changed these game terms')
  })

  it('uses plan field hints for recommendations', () => {
    const fields = buildCreatureTypeMonsterRecommendationFields({
      ...baseCreatureTypeCtx,
      currentValues: {
        languageAffinities: [],
        monsterRecommendations: {
          alignments: [],
          sizeIds: [],
          senseIds: [],
          skillRefs: [],
          breathWeaponRecommended: false,
        },
      },
    })

    const languages = fields.find((field) => 'name' in field && field.name === 'languageAffinities')
    expect(languages).toMatchObject({
      hint: 'Choose languages this creature type often understands. Leave this empty if languages vary widely.',
    })
  })
})
