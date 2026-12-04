import { describe, expect, it } from 'vitest'
import type { RefinementCtx, ZodIssue } from 'zod'

import { characterSchema } from '../../../runtime/character/sheet/sheet'
import { formatFieldMessage } from '../../../../validation/define-message'
import { creatureRuntimeHitPointsSchema } from '../../../runtime/character/sheet/creature-runtime-hit-points'
import { CREATURE_DAMAGE_DEFENSE_LISTS } from '../../../vocab/creature/damage-defense-list'
import {
  creatureAbilityScoresSchema,
  creatureSensesDraftSchema,
  creatureSensesSchema,
  refineCreatureTelepathyRange,
  TELEPATHY_MILE_FEET,
  refineCreatureSenseRanges,
  creatureMovementSchema,
  creatureStatBlockHitPointsSchema,
  creatureSkillProficiencyEntrySchema,
  creatureWeaponProficienciesSchema,
  creatureWeaponProficiencyTargetSchema,
  resolveDamageDefenseOptionState,
} from '../index'

describe('creatureAbilityScoresSchema', () => {
  it('accepts monster-scale ability scores', () => {
    expect(
      creatureAbilityScoresSchema.parse({
        str: 30,
        dex: 14,
        con: 28,
        int: 18,
        wis: 16,
        cha: 24,
      }),
    ).toEqual({
      str: 30,
      dex: 14,
      con: 28,
      int: 18,
      wis: 16,
      cha: 24,
    })
  })

  it('rejects scores above the shared creature ceiling', () => {
    expect(
      creatureAbilityScoresSchema.safeParse({
        str: 31,
        dex: 14,
        con: 28,
        int: 18,
        wis: 16,
        cha: 24,
      }).success,
    ).toBe(false)
  })
})

describe('creature hit point schemas', () => {
  it('parses runtime hit points for owned sheets or encounter state', () => {
    expect(creatureRuntimeHitPointsSchema.parse({ base: 42, current: 40, temporary: 5 })).toEqual({
      base: 42,
      current: 40,
      temporary: 5,
    })
  })

  it('rejects current hit points above base', () => {
    expect(
      creatureRuntimeHitPointsSchema.safeParse({ base: 10, current: 11, temporary: 0 }).success,
    ).toBe(false)
  })

  it('parses monster stat-block hit points with an optional formula', () => {
    expect(creatureStatBlockHitPointsSchema.parse({ average: 45, formula: '6d8 + 18' })).toEqual({
      average: 45,
      formula: '6d8 + 18',
    })
  })
})

describe('creature movement and senses', () => {
  it('uses existing creature movement and sense vocabulary', () => {
    expect(
      creatureMovementSchema.parse({
        walk: 30,
        fly: 60,
      }),
    ).toEqual({
      walk: 30,
      fly: 60,
    })

    expect(creatureSensesSchema.parse([{ type: 'darkvision', range: 60 }])).toEqual([
      { type: 'darkvision', range: 60 },
    ])
  })

  it('defaults omitted senses to an empty list', () => {
    expect(creatureSensesSchema.parse(undefined)).toEqual([])
  })

  it('allows draft senses without range until publish refinement', () => {
    expect(creatureSensesDraftSchema.parse([{ type: 'darkvision' }])).toEqual([
      { type: 'darkvision' },
    ])
  })
})

function refinementIssueCollector() {
  const issues: { message: string; path: (string | number)[] }[] = []
  const ctx = {
    addIssue: (issue: ZodIssue) => {
      issues.push({ message: issue.message, path: issue.path as (string | number)[] })
    },
  } as unknown as RefinementCtx
  return { issues, ctx }
}

describe('refineCreatureSenseRanges', () => {
  it('requires range on publish refinement', () => {
    const { issues, ctx } = refinementIssueCollector()
    refineCreatureSenseRanges([{ type: 'darkvision' }], ctx, ['senses'])
    expect(issues).toEqual([
      {
        message: 'Enter a range in feet for each sense.',
        path: ['senses', 0, 'range'],
      },
    ])
  })

  it('rejects a mile value on a sense range', () => {
    const { issues, ctx } = refinementIssueCollector()
    refineCreatureSenseRanges([{ type: 'darkvision', range: TELEPATHY_MILE_FEET }], ctx, ['senses'])
    expect(issues).toEqual([
      {
        message: 'Choose a sense range in feet.',
        path: ['senses', 0, 'range'],
      },
    ])
  })
})

describe('refineCreatureTelepathyRange', () => {
  it('accepts a feet preset and one mile', () => {
    const issues: string[] = []
    const ctx = {
      addIssue: (issue: { message: string }) => {
        issues.push(issue.message)
      },
    } as never
    refineCreatureTelepathyRange(60, ctx, ['communication', 'telepathy'])
    refineCreatureTelepathyRange(TELEPATHY_MILE_FEET, ctx, ['communication', 'telepathy'])
    expect(issues).toEqual([])
  })

  it('rejects a distance outside the telepathy presets', () => {
    const { issues, ctx } = refinementIssueCollector()
    refineCreatureTelepathyRange(15, ctx, ['communication', 'telepathy'])
    expect(issues).toHaveLength(1)
    expect(formatFieldMessage(issues[0]!.message)).toBe('Choose a telepathy range.')
    expect(issues[0]!.path).toEqual(['communication', 'telepathy'])
  })
})

describe('creature proficiency entries', () => {
  it('parses skill proficiency ranks and weapon targets', () => {
    expect(
      creatureSkillProficiencyEntrySchema.parse({ skill: 'perception', rank: 'expertise' }),
    ).toEqual({
      skill: 'perception',
      rank: 'expertise',
    })

    expect(
      creatureWeaponProficiencyTargetSchema.parse({
        weaponId: 'srd-cc-5.2.1:dagger',
      }),
    ).toEqual({
      weaponId: 'srd-cc-5.2.1:dagger',
    })
  })

  it('rejects weapon targets with both weaponId and weaponCategory', () => {
    expect(
      creatureWeaponProficiencyTargetSchema.safeParse({
        weaponId: 'srd-cc-5.2.1:dagger',
        weaponCategory: 'simple',
      }).success,
    ).toBe(false)
  })

  it('parses monster weapon proficiency grant sets', () => {
    expect(
      creatureWeaponProficienciesSchema.parse({
        categories: ['simple'],
        items: ['srd-cc-5.2.1:dagger'],
      }),
    ).toEqual({
      categories: ['simple'],
      items: ['srd-cc-5.2.1:dagger'],
    })
    expect(creatureWeaponProficienciesSchema.parse({})).toEqual({
      categories: [],
      items: [],
    })
  })
})

describe('character schema creature reuse', () => {
  it('keeps character ability scores and hit points shape stable', () => {
    const parsed = characterSchema.parse({
      id: 'char_1',
      name: 'Seren',
      rulesetId: 'srd-cc-5.2.1',
      characterType: 'pc',
      userId: 'user_1',
      classes: [{ classId: 'srd-cc-5.2.1:fighter', level: 1 }],
      species: { id: 'srd-cc-5.2.1:human' },
      alignment: 'ng',
      gender: 'male',
      xp: 0,
      abilityScores: {
        str: 16,
        dex: 14,
        con: 15,
        int: 10,
        wis: 12,
        cha: 8,
      },
      hitPoints: { base: 12, current: 12, temporary: 0 },
      proficiencies: {},
      equipment: {},
      wealth: {},
      vital: { status: 'alive' },
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    })

    expect(parsed.abilityScores).toEqual({
      str: 16,
      dex: 14,
      con: 15,
      int: 10,
      wis: 12,
      cha: 8,
    })
    expect(parsed.hitPoints).toEqual({ base: 12, current: 12, temporary: 0 })
  })
})

describe('creature damage-defense list vocabulary', () => {
  it('preserves cross-list iteration order', () => {
    expect(CREATURE_DAMAGE_DEFENSE_LISTS).toEqual(['vulnerabilities', 'resistances', 'immunities'])
  })
})

describe('resolveDamageDefenseOptionState', () => {
  it('disables damage types already assigned to another defense list', () => {
    expect(
      resolveDamageDefenseOptionState('fire', 'resistances', {
        vulnerabilities: ['fire'],
        resistances: [],
        immunities: [],
      }),
    ).toEqual({
      disabled: true,
      disabledReason: 'Already in Vulnerabilities',
    })
  })

  it('leaves options enabled when the type is only on the active list', () => {
    expect(
      resolveDamageDefenseOptionState('fire', 'vulnerabilities', {
        vulnerabilities: ['fire'],
        resistances: [],
        immunities: [],
      }),
    ).toEqual({ disabled: false })
  })
})
