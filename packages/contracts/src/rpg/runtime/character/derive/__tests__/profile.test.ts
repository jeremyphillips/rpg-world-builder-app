import { describe, expect, it } from 'vitest'

import { systemDefaultArmorClassRules } from '../../../../campaign/patches/campaign-mechanics-patch'
import { resolvedField, unavailableField } from '../../../../primitives/mechanics/derived-field'
import type { ClassStored } from '../../../../content/classes/class'
import type { SkillProficiency } from '../../../../content/skill-proficiency'
import {
  deriveCharacterProfile,
  findSkillProficiencyRank,
  type CharacterDerivationInput,
} from '../profile'

const storedFighter: ClassStored = {
  id: 'srd-cc-5.2.1:fighter',
  slug: 'fighter',
  rulesetId: 'srd-cc-5.2.1',
  catalogLayer: 'system',
  status: 'published',
  campaignId: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  name: 'Fighter',
  primaryAbilities: ['str'],
  hitDie: 10,
  proficiencies: {
    savingThrows: ['str', 'con'],
    armor: { categories: ['light', 'medium'], items: [] },
    weapons: { categories: ['simple', 'martial'], items: [] },
    skills: { categories: [], items: [] },
  },
  characterCreation: {
    proficiencies: {
      skills: {
        choices: [{ id: 'class-skills', choose: 2, from: ['athletics'] }],
      },
    },
  },
  features: [],
}

const fighterClass = storedFighter

const athleticsSkill = {
  id: 'srd-cc-5.2.1:athletics',
  slug: 'athletics',
  rulesetId: 'srd-cc-5.2.1',
  catalogLayer: 'system',
  status: 'published',
  campaignId: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  name: 'Athletics',
  ability: 'str',
  examples: ['Jump farther than normal', 'Stay afloat in rough water', 'Break something'],
} as const satisfies SkillProficiency

const armorClassRules = systemDefaultArmorClassRules()

const completeInput: CharacterDerivationInput = {
  armorClassRules,
  level: 1,
  abilityScores: { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 },
  characterClass: fighterClass,
  proficiencies: {
    skills: [{ skill: 'athletics', rank: 'proficient' }],
    weapons: [],
    armor: [],
    tools: [],
    languages: [],
  },
  skillProficiencies: [athleticsSkill],
}

describe('deriveCharacterProfile', () => {
  it('tolerates empty input without throwing', () => {
    expect(() =>
      deriveCharacterProfile({
        armorClassRules,
        level: 1,
        proficiencies: { skills: [], weapons: [], armor: [], tools: [], languages: [] },
        skillProficiencies: [],
      }),
    ).not.toThrow()
  })

  it('derives baseline defenses from level and ruleset AC base when class is missing', () => {
    const profile = deriveCharacterProfile({
      armorClassRules,
      level: 1,
      abilityScores: { dex: 14 },
      proficiencies: { skills: [], weapons: [], armor: [], tools: [], languages: [] },
      skillProficiencies: [athleticsSkill],
    })

    expect(profile.proficiencyBonus).toBe(2)
    expect(profile.maxHp).toBeUndefined()
    expect(profile.ac).toEqual(resolvedField(12))
  })

  it('derives ruleset base AC with neutral DEX modifier when dex is unset', () => {
    const profile = deriveCharacterProfile({
      armorClassRules,
      level: 1,
      proficiencies: { skills: [], weapons: [], armor: [], tools: [], languages: [] },
      skillProficiencies: [],
    })

    expect(profile.proficiencyBonus).toBe(2)
    expect(profile.ac).toEqual(resolvedField(10))
  })

  it('derives hit die max HP with neutral CON modifier when con is unset', () => {
    const profile = deriveCharacterProfile({
      armorClassRules,
      level: 1,
      characterClass: fighterClass,
      proficiencies: { skills: [], weapons: [], armor: [], tools: [], languages: [] },
      skillProficiencies: [],
    })

    expect(profile.maxHp).toBe(10)
  })

  it('derives level-1 fighter stats from complete input', () => {
    const profile = deriveCharacterProfile(completeInput)

    expect(profile.proficiencyBonus).toBe(2)
    expect(profile.maxHp).toBe(11)
    expect(profile.ac).toEqual(resolvedField(12))
    expect(profile.abilityScores.str).toEqual({ score: 15, modifier: 2 })
    expect(profile.savingThrows.find((save) => save.ability === 'str')).toMatchObject({
      proficient: true,
      bonus: 4,
    })
    expect(profile.skills.find((skill) => skill.skillId === 'athletics')).toMatchObject({
      modifier: 4,
      rank: 'proficient',
    })
    expect(profile.spellcasting).toBeNull()
  })

  it('does not fall back to unarmored AC when equipped armor is unresolved', () => {
    const profile = deriveCharacterProfile({
      armorClassRules,
      level: 1,
      abilityScores: { dex: 14 },
      proficiencies: { skills: [], weapons: [], armor: [], tools: [], languages: [] },
      skillProficiencies: [],
      unresolvedEquippedArmor: true,
    })

    expect(profile.ac).toEqual(unavailableField('missing-reference'))
  })
})

describe('findSkillProficiencyRank', () => {
  it('returns the rank for a known skill id', () => {
    expect(findSkillProficiencyRank(completeInput.proficiencies, 'athletics')).toBe('proficient')
  })

  it('returns undefined when the skill is not proficient', () => {
    expect(findSkillProficiencyRank(completeInput.proficiencies, 'stealth')).toBeUndefined()
  })
})
