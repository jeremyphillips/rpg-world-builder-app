import { describe, expect, it } from 'vitest'

import {
  monsterActionFamilyRecommendationSchema,
  monsterRecommendationsPatchSchema,
  monsterRecommendationsSchema,
} from './monster-recommendations'

describe('monsterRecommendationsSchema', () => {
  it('parses dragon seed-shaped recommendations', () => {
    expect(
      monsterRecommendationsSchema.parse({
        senseIds: ['darkvision', 'blindsight'],
        skillRefs: ['perception', 'stealth'],
        actionFamilies: [{ definitionId: 'save', familyId: 'breath-weapon' }],
      }),
    ).toMatchObject({
      senseIds: ['darkvision', 'blindsight'],
    })
  })

  it('rejects an empty object', () => {
    expect(monsterRecommendationsSchema.safeParse({}).success).toBe(false)
    expect(monsterRecommendationsPatchSchema.safeParse({}).success).toBe(false)
  })

  it('allows field-level empty arrays', () => {
    expect(monsterRecommendationsPatchSchema.parse({ actionFamilies: [] })).toEqual({
      actionFamilies: [],
    })
  })

  it('rejects unsupported action families and duplicate pairs', () => {
    expect(
      monsterActionFamilyRecommendationSchema.safeParse({
        definitionId: 'natural-weapon',
        familyId: 'breath-weapon',
      }).success,
    ).toBe(false)

    expect(
      monsterRecommendationsSchema.safeParse({
        actionFamilies: [
          { definitionId: 'save', familyId: 'breath-weapon' },
          { definitionId: 'save', familyId: 'breath-weapon' },
        ],
      }).success,
    ).toBe(false)
  })

  it('rejects qualified skill catalog ids in skillRefs', () => {
    expect(
      monsterRecommendationsSchema.safeParse({
        skillRefs: ['srd-cc-5.2.1:perception'],
      }).success,
    ).toBe(false)
    expect(
      monsterRecommendationsSchema.safeParse({
        skillRefs: ['perception'],
      }).success,
    ).toBe(true)
  })

  it('rejects duplicate alignment ids', () => {
    expect(
      monsterRecommendationsSchema.safeParse({
        alignments: ['lg', 'lg'],
      }).success,
    ).toBe(false)
  })
})
