import { describe, expect, it } from 'vitest'
import {
  ABILITY_IDS,
  ABILITY_SCORE_MAX,
  ABILITY_SCORE_MIN,
  CHARACTER_ABILITY_SCORE_MAX,
  NEUTRAL_ABILITY_SCORE,
  neutralAbilityScores,
  abilitySchema,
  abilityScoreSchema,
  buildGroupedSpellcastingAbilityOptions,
  characterAbilityScoreSchema,
  getAbilityCompactLabel,
  getAbilitySentenceForm,
} from './ability'
import { formatFieldMessage } from '../../validation/define-message'
import { abilityValidationMessages } from './ability-messages'

describe('abilitySchema', () => {
  it('accepts every known ability id', () => {
    for (const id of ABILITY_IDS) {
      expect(abilitySchema.parse(id)).toBe(id)
    }
  })

  it('rejects full names and unknown values', () => {
    expect(abilitySchema.safeParse('Strength').success).toBe(false)
    expect(abilitySchema.safeParse('luck').success).toBe(false)
  })
})

describe('abilityScoreSchema', () => {
  it('accepts the full creature range', () => {
    expect(abilityScoreSchema.parse(ABILITY_SCORE_MIN)).toBe(ABILITY_SCORE_MIN)
    expect(abilityScoreSchema.parse(ABILITY_SCORE_MAX)).toBe(ABILITY_SCORE_MAX)
  })

  it('rejects out-of-range and non-integer values', () => {
    expect(abilityScoreSchema.safeParse(0).success).toBe(false)
    expect(abilityScoreSchema.safeParse(ABILITY_SCORE_MAX + 1).success).toBe(false)
    expect(abilityScoreSchema.safeParse(10.5).success).toBe(false)
  })

  it('uses compact range copy for out-of-range creature scores', () => {
    const tooSmall = abilityScoreSchema.safeParse(0)
    const tooBig = abilityScoreSchema.safeParse(ABILITY_SCORE_MAX + 1)
    expect(tooSmall.success).toBe(false)
    expect(tooBig.success).toBe(false)
    if (tooSmall.success || tooBig.success) return
    const rangeMessage = abilityValidationMessages.scoreOutOfRange({
      min: ABILITY_SCORE_MIN,
      max: ABILITY_SCORE_MAX,
    })
    expect(tooSmall.error.issues).toHaveLength(1)
    expect(tooBig.error.issues).toHaveLength(1)
    expect(tooSmall.error.issues[0]?.message).toBe(rangeMessage)
    expect(tooBig.error.issues[0]?.message).toBe(rangeMessage)
  })
})

describe('neutralAbilityScores', () => {
  it('sets every ability to the modifier-zero score', () => {
    expect(abilityScoreSchema.parse(NEUTRAL_ABILITY_SCORE)).toBe(NEUTRAL_ABILITY_SCORE)
    expect(neutralAbilityScores()).toEqual({
      str: NEUTRAL_ABILITY_SCORE,
      dex: NEUTRAL_ABILITY_SCORE,
      con: NEUTRAL_ABILITY_SCORE,
      int: NEUTRAL_ABILITY_SCORE,
      wis: NEUTRAL_ABILITY_SCORE,
      cha: NEUTRAL_ABILITY_SCORE,
    })
  })
})

describe('characterAbilityScoreSchema', () => {
  it('caps at the character maximum', () => {
    expect(characterAbilityScoreSchema.parse(CHARACTER_ABILITY_SCORE_MAX)).toBe(
      CHARACTER_ABILITY_SCORE_MAX,
    )
    expect(characterAbilityScoreSchema.safeParse(CHARACTER_ABILITY_SCORE_MAX + 1).success).toBe(
      false,
    )
  })

  it('uses one compact range message above the character maximum', () => {
    const result = characterAbilityScoreSchema.safeParse(ABILITY_SCORE_MAX + 1)
    expect(result.success).toBe(false)
    if (result.success) return
    expect(result.error.issues).toHaveLength(1)
    expect(result.error.issues[0]?.message).toBe(
      abilityValidationMessages.scoreOutOfRange({
        min: ABILITY_SCORE_MIN,
        max: CHARACTER_ABILITY_SCORE_MAX,
      }),
    )
  })
})

describe('buildGroupedSpellcastingAbilityOptions', () => {
  it('groups standard and unusual spellcasting abilities', () => {
    expect(buildGroupedSpellcastingAbilityOptions()).toEqual([
      {
        label: 'Common abilities',
        options: [
          { value: 'int', label: 'Intelligence' },
          { value: 'wis', label: 'Wisdom' },
          { value: 'cha', label: 'Charisma' },
        ],
      },
      {
        label: 'Other abilities',
        options: [
          { value: 'str', label: 'Strength' },
          { value: 'dex', label: 'Dexterity' },
          { value: 'con', label: 'Constitution' },
        ],
      },
    ])
  })
})

describe('ability sentence forms', () => {
  it('returns lowercase ability phrases for generated prose', () => {
    expect(getAbilitySentenceForm('str', 1)).toBe('strength')
    expect(getAbilitySentenceForm('cha', 2)).toBe('charisma')
  })
})

describe('getAbilityCompactLabel', () => {
  it('returns uppercase abbreviations from vocabulary entries', () => {
    expect(getAbilityCompactLabel('str')).toBe('STR')
    expect(getAbilityCompactLabel('dex')).toBe('DEX')
    expect(getAbilityCompactLabel('int')).toBe('INT')
  })

  it('falls back to an uppercased raw id', () => {
    expect(getAbilityCompactLabel('custom')).toBe('CUSTOM')
  })
})

describe('abilityValidationMessages', () => {
  it('formats the compact score range message', () => {
    expect(
      formatFieldMessage(
        abilityValidationMessages.scoreOutOfRange({
          min: ABILITY_SCORE_MIN,
          max: CHARACTER_ABILITY_SCORE_MAX,
        }),
      ),
    ).toBe('Must be 1–20.')
  })
})
