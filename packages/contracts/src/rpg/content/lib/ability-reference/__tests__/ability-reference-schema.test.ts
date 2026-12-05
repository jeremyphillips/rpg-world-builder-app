import { describe, expect, it } from 'vitest'

import {
  ABILITY_CALCULATION_PROFICIENCY_DEFAULT,
  abilityCalculationPublishSchema,
  abilityReferenceSchema,
} from '../ability-reference-schema'
import { resolveAbilityReference } from '../resolve-ability-reference'

describe('abilityReferenceSchema', () => {
  it('accepts explicit and shared references', () => {
    expect(abilityReferenceSchema.parse({ kind: 'ability', ability: 'int' })).toEqual({
      kind: 'ability',
      ability: 'int',
    })
    expect(abilityReferenceSchema.parse({ kind: 'shared', entryId: 'spellcasting' })).toEqual({
      kind: 'shared',
      entryId: 'spellcasting',
    })
  })
})

describe('abilityCalculationPublishSchema', () => {
  it('defaults proficiency when omitted', () => {
    expect(
      abilityCalculationPublishSchema.parse({
        reference: { kind: 'ability', ability: 'wis' },
      }),
    ).toEqual({
      reference: { kind: 'ability', ability: 'wis' },
      proficient: ABILITY_CALCULATION_PROFICIENCY_DEFAULT,
    })
  })

  it('preserves explicit false proficiency', () => {
    expect(
      abilityCalculationPublishSchema.parse({
        reference: { kind: 'shared', entryId: 'cast' },
        proficient: false,
      }).proficient,
    ).toBe(false)
  })
})

describe('resolveAbilityReference', () => {
  const index = new Map([
    [
      'spellcasting',
      {
        id: 'spellcasting',
        section: 'actions' as const,
        ability: 'int' as const,
        name: 'Spellcasting',
      },
    ],
  ])

  it('returns explicit abilities without the index', () => {
    expect(resolveAbilityReference({ kind: 'ability', ability: 'cha' }, index)).toBe('cha')
  })

  it('resolves shared entry ids from the index', () => {
    expect(resolveAbilityReference({ kind: 'shared', entryId: 'spellcasting' }, index)).toBe('int')
    expect(resolveAbilityReference({ kind: 'shared', entryId: 'missing' }, index)).toBeUndefined()
  })
})
