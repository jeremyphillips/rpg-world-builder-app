import { describe, expect, it } from 'vitest'

import { defaultCampaignRules } from '../../lib/form-options/content-campaign-rules'
import { buildSeedCreatureTypeVocabulary } from '@/features/vocabulary'

import {
  allowedCharacterCreatureTypesFromCtx,
  getCharacterCreatureTypeFieldOptions,
  getCreatureTypeLabel,
} from './creature-type-field-options'

const seedVocabulary = buildSeedCreatureTypeVocabulary()

describe('getCharacterCreatureTypeFieldOptions', () => {
  it('defaults to humanoid when campaign rules are absent', () => {
    expect(getCharacterCreatureTypeFieldOptions()).toEqual([
      { value: 'humanoid', label: 'Humanoid' },
    ])
  })

  it('returns all allowed types from campaign rules', () => {
    expect(
      getCharacterCreatureTypeFieldOptions({
        campaignRules: {
          ...defaultCampaignRules(),
          allowedCharacterCreatureTypes: ['humanoid', 'fey'],
        },
        creatureTypeVocabulary: seedVocabulary,
      }),
    ).toEqual([
      { value: 'humanoid', label: 'Humanoid' },
      { value: 'fey', label: 'Fey' },
    ])
  })

  it('omits allowed types that are disabled in campaign vocabulary', () => {
    const vocabulary = {
      labelById: { humanoid: 'Humanoid', fey: 'Fey' },
      activeIds: new Set(['humanoid']),
      languageAffinitiesById: {},
      monsterRecommendationsById: {},
    }

    expect(
      getCharacterCreatureTypeFieldOptions({
        campaignRules: {
          ...defaultCampaignRules(),
          allowedCharacterCreatureTypes: ['humanoid', 'fey'],
        },
        creatureTypeVocabulary: vocabulary,
      }),
    ).toEqual([{ value: 'humanoid', label: 'Humanoid' }])
  })
})

describe('allowedCharacterCreatureTypesFromCtx', () => {
  it('reads allowed types from ctx', () => {
    expect(
      allowedCharacterCreatureTypesFromCtx({
        campaignRules: {
          ...defaultCampaignRules(),
          allowedCharacterCreatureTypes: ['construct'],
        },
      }),
    ).toEqual(['construct'])
  })
})

describe('getCreatureTypeLabel', () => {
  it('uses campaign vocabulary labels when provided', () => {
    expect(
      getCreatureTypeLabel('fey', {
        creatureTypeVocabulary: {
          labelById: { fey: 'Custom Fey' },
          activeIds: new Set(['fey']),
          languageAffinitiesById: {},
          monsterRecommendationsById: {},
        },
      }),
    ).toBe('Custom Fey')
  })
})
