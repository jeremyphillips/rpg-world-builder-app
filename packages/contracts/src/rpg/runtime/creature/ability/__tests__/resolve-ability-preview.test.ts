import { describe, expect, it } from 'vitest'

import { proficiencyBonusForChallengeRating } from '../../../../vocab/challenge-rating'

import { abilityAttackBonus } from '../ability-attack-bonus'
import { abilitySaveDcValue } from '../ability-save-dc-value'
import { resolveAbilityPreview } from '../resolve-ability-preview'
import { abilitySaveDc, spellAttackBonus } from '../spell-dc'

describe('abilityAttackBonus and abilitySaveDcValue', () => {
  it('computes non-proficient attack and save DC', () => {
    expect(abilityAttackBonus({ abilityScore: 18, proficiency: { applies: false } })).toBe(4)
    expect(abilitySaveDcValue({ abilityScore: 18, proficiency: { applies: false } })).toBe(12)
  })

  it('computes proficient attack and save DC', () => {
    expect(
      abilityAttackBonus({
        abilityScore: 18,
        proficiency: { applies: true, bonus: 2 },
      }),
    ).toBe(6)
    expect(
      abilitySaveDcValue({
        abilityScore: 18,
        proficiency: { applies: true, bonus: 2 },
      }),
    ).toBe(14)
  })

  it('uses score 10 as +0 modifier when proficiency is excluded', () => {
    expect(abilityAttackBonus({ abilityScore: 10, proficiency: { applies: false } })).toBe(0)
    expect(abilitySaveDcValue({ abilityScore: 10, proficiency: { applies: false } })).toBe(8)
  })

  it('applies a stored bonus of 0 when proficiency is included', () => {
    expect(
      abilityAttackBonus({
        abilityScore: 10,
        proficiency: { applies: true, bonus: 0 },
      }),
    ).toBe(0)
    expect(
      abilitySaveDcValue({
        abilityScore: 10,
        proficiency: { applies: true, bonus: 0 },
      }),
    ).toBe(8)
  })
})

describe('spell-dc parity', () => {
  it('matches prior abilitySaveDc and spellAttackBonus numbers', () => {
    expect(abilitySaveDc(18, 2)).toBe(14)
    expect(spellAttackBonus(18, 2)).toBe(6)
    expect(abilitySaveDc(16, 4)).toBe(15)
    expect(spellAttackBonus(20, 5)).toBe(10)
  })
})

describe('resolveAbilityPreview', () => {
  it('resolves ability-attack when proficient', () => {
    expect(
      resolveAbilityPreview('ability-attack', {
        abilityScore: 18,
        proficiencyBonus: 2,
        proficient: true,
      }),
    ).toMatchObject({ status: 'resolved', value: 6 })
  })

  it('resolves ability-attack when not proficient', () => {
    expect(
      resolveAbilityPreview('ability-attack', {
        abilityScore: 18,
        proficient: false,
      }),
    ).toMatchObject({ status: 'resolved', value: 4 })
  })

  it('resolves ability-save-dc when proficient', () => {
    expect(
      resolveAbilityPreview('ability-save-dc', {
        abilityScore: 18,
        proficiencyBonus: 2,
        proficient: true,
      }),
    ).toMatchObject({ status: 'resolved', value: 14 })
  })

  it('resolves ability-save-dc when not proficient', () => {
    expect(
      resolveAbilityPreview('ability-save-dc', {
        abilityScore: 10,
        proficient: false,
      }),
    ).toMatchObject({ status: 'resolved', value: 8 })
  })

  it('resolves spell-attack and spell-save-dc with included proficiency', () => {
    expect(
      resolveAbilityPreview('spell-attack', {
        abilityScore: 18,
        proficiencyBonus: 2,
      }),
    ).toMatchObject({ status: 'resolved', value: 6 })
    expect(
      resolveAbilityPreview('spell-save-dc', {
        abilityScore: 18,
        proficiencyBonus: 2,
      }),
    ).toMatchObject({ status: 'resolved', value: 14 })
  })

  it('returns incomplete for missing score', () => {
    expect(
      resolveAbilityPreview('ability-attack', {
        proficiencyBonus: 2,
        proficient: true,
      }),
    ).toEqual({ status: 'incomplete', missing: 'ability-score' })
  })

  it('returns incomplete for missing proficiency bonus when proficiency applies', () => {
    expect(
      resolveAbilityPreview('ability-attack', {
        abilityScore: 18,
        proficient: true,
      }),
    ).toEqual({ status: 'incomplete', missing: 'proficiency-bonus' })
    expect(
      resolveAbilityPreview('spell-attack', {
        abilityScore: 18,
      }),
    ).toEqual({ status: 'incomplete', missing: 'proficiency-bonus' })
  })

  it('returns incomplete for missing authored proficiency boolean', () => {
    expect(
      resolveAbilityPreview('ability-save-dc', {
        abilityScore: 18,
        proficiencyBonus: 2,
      }),
    ).toEqual({ status: 'incomplete', missing: 'proficiency-choice' })
  })

  it('returns incomplete for non-finite scores', () => {
    expect(
      resolveAbilityPreview('spell-save-dc', {
        abilityScore: Number.NaN,
        proficiencyBonus: 2,
      }),
    ).toEqual({ status: 'incomplete', missing: 'ability-score' })
    expect(
      resolveAbilityPreview('spell-save-dc', {
        abilityScore: Number.POSITIVE_INFINITY,
        proficiencyBonus: 2,
      }),
    ).toEqual({ status: 'incomplete', missing: 'ability-score' })
  })
})

describe('proficiencyBonusForChallengeRating', () => {
  it('returns undefined for unknown ratings', () => {
    expect(proficiencyBonusForChallengeRating(undefined)).toBeUndefined()
    expect(proficiencyBonusForChallengeRating('not-a-cr')).toBeUndefined()
    expect(proficiencyBonusForChallengeRating(5)).toBeUndefined()
  })

  it('returns table bonus for known challenge ratings', () => {
    expect(proficiencyBonusForChallengeRating('5')).toBe(3)
    expect(proficiencyBonusForChallengeRating('1/2')).toBe(2)
  })
})
