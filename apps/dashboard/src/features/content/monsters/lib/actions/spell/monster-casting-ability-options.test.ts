import {
  proficiencyBonusForChallengeRating,
  resolveMonsterActionAttackProfile,
  type ResolveMonsterActionAttackProfileInput,
} from '@rpg/contracts'
import { isFieldOptionGroup } from '@rpg/ui/form'
import { describe, expect, it, vi } from 'vitest'

import {
  projectAbilityPreviewOptions,
  projectAbilityPreviewTrailing,
  type AbilityPreviewProjectionFacts,
} from '@/lib/forms/project-ability-preview'

import {
  resolveMonsterCreateDefaultValues,
  type MonsterFormValues,
} from '../../monster-form-values'
import { monsterCastingAbilitySelectOptions } from './monster-casting-ability-options'

function trailingText(
  options: ReturnType<typeof projectAbilityPreviewOptions>,
  value: string,
): string | undefined {
  for (const item of options) {
    if (!isFieldOptionGroup(item)) continue
    const match = item.options.find((option) => option.value === value)
    if (match) return match.trailing?.text
  }
  return undefined
}

function projectionFacts(
  values: MonsterFormValues,
  proficient?: boolean,
): AbilityPreviewProjectionFacts {
  return {
    abilityScores: values.abilityScores,
    proficiencyBonus: proficiencyBonusForChallengeRating(values.challengeRating),
    proficient: typeof proficient === 'boolean' ? proficient : undefined,
  }
}

const scores = { str: 20, dex: 14, con: 12, int: 16, wis: 10, cha: 8 }

describe('monsterCastingAbilitySelectOptions', () => {
  it('puts shared sources ahead of common and other abilities', () => {
    const values = resolveMonsterCreateDefaultValues()
    values.challengeRating = '5'
    values.abilityScores.int = 16
    values.actions = [
      {
        id: 'spellcasting',
        kind: 'spell',
        name: 'Spellcasting',
        castingAbility: { kind: 'ability', ability: 'int' },
        spells: [],
      },
    ]
    values.bonusActions = [
      {
        id: 'step',
        kind: 'spell',
        name: 'Misty Step',
        castingAbility: { kind: 'shared', entryId: 'spellcasting' },
        spells: [],
      },
    ]
    const options = monsterCastingAbilitySelectOptions(values, 'step', 'save-dc')
    expect(options.map((group) => (isFieldOptionGroup(group) ? group.label : ''))).toEqual([
      "Use another action's ability",
      'Common abilities',
      'Other abilities',
    ])
    const other = options[2]
    expect(isFieldOptionGroup(other!) && other.options.map((option) => option.value)).toEqual([
      'str',
      'dex',
      'con',
    ])
  })

  it('derives spell save dc trailing from ability scores and challenge rating', () => {
    const values = resolveMonsterCreateDefaultValues()
    values.challengeRating = '5'
    values.abilityScores.int = 16
    expect(projectAbilityPreviewTrailing('spell-save-dc', projectionFacts(values), 'int')).toEqual({
      text: 'DC 14',
      variant: 'strong',
    })
  })

  it('uses attack bonus trailing for a spell attack, including a shared source', () => {
    const values = resolveMonsterCreateDefaultValues()
    values.challengeRating = '5'
    values.abilityScores = { ...values.abilityScores, ...scores }
    values.actions = [
      {
        id: 'spellcasting',
        kind: 'spell',
        name: 'Spellcasting',
        castingAbility: { kind: 'ability', ability: 'int' },
        spells: [],
      },
    ]
    const options = monsterCastingAbilitySelectOptions(values, 'bolt', 'attack-bonus')
    const profile = resolveMonsterActionAttackProfile({
      action: {
        id: 'bolt',
        kind: 'attack',
        name: 'Bolt',
        bonusSource: {
          kind: 'spellcasting',
          castingAbility: { kind: 'shared', entryId: 'spellcasting' },
        },
        damage: { dice: { count: 1, faces: 10 } },
        damageType: 'force',
      } as ResolveMonsterActionAttackProfileInput['action'],
      monster: {
        abilityScores: values.abilityScores,
        actions: values.actions,
      } as ResolveMonsterActionAttackProfileInput['monster'],
      equipmentCatalog: new Map(),
      proficiencyBonus: 3,
      magicPropertyProvider: () => undefined,
    })
    expect(profile.status).toBe('resolved')
    if (profile.status !== 'resolved') return
    expect(trailingText(options, 'shared:spellcasting')).toBe(
      `+${profile.value.attackBonus} to hit`,
    )
    expect(
      projectAbilityPreviewTrailing('spell-attack', projectionFacts(values), 'int')?.text,
    ).toBe(`+${profile.value.attackBonus} to hit`)
  })

  it('omits trailing when challenge rating is unset', () => {
    const values = resolveMonsterCreateDefaultValues()
    values.abilityScores.int = 16
    expect(
      projectAbilityPreviewTrailing('spell-save-dc', projectionFacts(values), 'int'),
    ).toBeUndefined()
    expect(
      projectAbilityPreviewTrailing('spell-attack', projectionFacts(values), 'int'),
    ).toBeUndefined()
  })

  it('keeps a shared source selectable without trailing when the entry cannot be resolved', async () => {
    vi.doMock('@rpg/contracts', async (importOriginal) => ({
      ...(await importOriginal<typeof import('@rpg/contracts')>()),
      findSpellCastingSource: () => undefined,
    }))
    vi.resetModules()
    const { monsterCastingAbilitySelectOptions: optionsForValues } =
      await import('./monster-casting-ability-options')

    const values = resolveMonsterCreateDefaultValues()
    values.challengeRating = '5'
    values.abilityScores.int = 16
    values.actions = [
      {
        id: 'spellcasting',
        kind: 'spell',
        name: 'Spellcasting',
        castingAbility: { kind: 'ability', ability: 'int' },
        spells: [],
      },
    ]
    values.bonusActions = [
      {
        id: 'step',
        kind: 'spell',
        name: 'Misty Step',
        castingAbility: { kind: 'shared', entryId: 'spellcasting' },
        spells: [],
      },
    ]
    const options = optionsForValues(values, 'step', 'save-dc')
    const sharedGroup = options[0]
    expect(
      isFieldOptionGroup(sharedGroup!) && sharedGroup.options.map((option) => option.value),
    ).toEqual(['shared:spellcasting'])
    expect(trailingText(options, 'shared:spellcasting')).toBeUndefined()

    vi.doUnmock('@rpg/contracts')
    vi.resetModules()
  })
})

describe('projectAbilityPreviewOptions (ability-attack via monster facts)', () => {
  it('orders strength and dexterity ahead of the other abilities', () => {
    const values = resolveMonsterCreateDefaultValues()
    const options = projectAbilityPreviewOptions('ability-attack', projectionFacts(values, true))
    expect(options.map((group) => (isFieldOptionGroup(group) ? group.label : ''))).toEqual([
      'Common abilities',
      'Other abilities',
    ])
    const [common, other] = options
    expect(isFieldOptionGroup(common!) && common.options.map((option) => option.value)).toEqual([
      'str',
      'dex',
    ])
    expect(isFieldOptionGroup(other!) && other.options.map((option) => option.value)).toEqual([
      'con',
      'int',
      'wis',
      'cha',
    ])
  })

  it('matches the resolved ability attack bonus and omits a preview without proficiency', () => {
    const values = resolveMonsterCreateDefaultValues()
    values.challengeRating = '5'
    values.abilityScores = { ...values.abilityScores, ...scores }
    const options = projectAbilityPreviewOptions('ability-attack', projectionFacts(values, true))
    const profile = resolveMonsterActionAttackProfile({
      action: {
        id: 'slash',
        kind: 'attack',
        name: 'Slash',
        bonusSource: { kind: 'ability', ability: 'str', proficient: true },
        damage: { dice: { count: 1, faces: 8 } },
        damageType: 'slashing',
      } as ResolveMonsterActionAttackProfileInput['action'],
      monster: { abilityScores: values.abilityScores },
      equipmentCatalog: new Map(),
      proficiencyBonus: 3,
      magicPropertyProvider: () => undefined,
    })
    expect(profile.status).toBe('resolved')
    if (profile.status !== 'resolved') return
    expect(trailingText(options, 'str')).toBe(`+${profile.value.attackBonus} to hit`)
    expect(
      projectAbilityPreviewTrailing('ability-attack', projectionFacts(values, undefined), 'str'),
    ).toBeUndefined()
    expect(
      trailingText(
        projectAbilityPreviewOptions('ability-attack', projectionFacts(values, undefined)),
        'dex',
      ),
    ).toBeUndefined()
  })

  it('shows the modifier when proficiency is off and omits trailing when proficiency is on without challenge rating', () => {
    const values = resolveMonsterCreateDefaultValues()
    values.abilityScores = { ...values.abilityScores, str: 10, dex: 8 }
    expect(
      projectAbilityPreviewTrailing('ability-attack', projectionFacts(values, false), 'str')?.text,
    ).toBe('+0 to hit')
    expect(
      projectAbilityPreviewTrailing('ability-attack', projectionFacts(values, false), 'dex')?.text,
    ).toBe('-1 to hit')
    expect(
      projectAbilityPreviewTrailing('ability-attack', projectionFacts(values, true), 'str'),
    ).toBeUndefined()
  })
})
