import { describe, expect, it } from 'vitest'

import type { SaveMethodDcSource } from '../../content/lib/saving-throw/schema'
import { resolveSaveDc } from './resolve-save-dc'

describe('resolveSaveDc', () => {
  it('resolves a fixed DC without context', () => {
    const source: SaveMethodDcSource = { kind: 'fixed', dc: 17 }
    expect(resolveSaveDc(source, {})).toEqual({ status: 'resolved', value: 17 })
  })

  it('resolves an ability DC with proficiency', () => {
    const source: SaveMethodDcSource = {
      kind: 'ability',
      reference: { kind: 'ability', ability: 'con' },
      proficient: true,
    }
    expect(resolveSaveDc(source, { abilityScores: { con: 16 }, proficiencyBonus: 3 })).toEqual({
      status: 'resolved',
      value: 14,
    })
  })

  it('resolves an ability DC from a shared spellcasting profile', () => {
    const source: SaveMethodDcSource = {
      kind: 'ability',
      reference: { kind: 'shared', entryId: 'spellcasting' },
      proficient: true,
    }
    expect(
      resolveSaveDc(source, {
        abilityScores: { int: 16 },
        proficiencyBonus: 4,
        spellcastingSections: {
          actions: [
            {
              id: 'spellcasting',
              kind: 'spell',
              name: 'Spellcasting',
              castingAbility: { kind: 'ability', ability: 'int' },
            },
          ],
        },
      }),
    ).toEqual({ status: 'resolved', value: 15 })
  })

  it('resolves caster DC from the caster spellcasting score', () => {
    const source: SaveMethodDcSource = { kind: 'caster' }
    expect(resolveSaveDc(source, { spellcastingAbilityScore: 14, proficiencyBonus: 2 })).toEqual({
      status: 'resolved',
      value: 12,
    })
  })

  it('returns incomplete when ability score is missing', () => {
    const source: SaveMethodDcSource = {
      kind: 'ability',
      reference: { kind: 'ability', ability: 'str' },
      proficient: false,
    }
    expect(resolveSaveDc(source, { proficiencyBonus: 2 })).toEqual({
      status: 'incomplete',
      missing: 'ability-score',
    })
  })

  it('returns incomplete when spellcasting reference is missing', () => {
    const source: SaveMethodDcSource = { kind: 'caster' }
    expect(resolveSaveDc(source, {})).toEqual({
      status: 'incomplete',
      missing: 'spellcasting-reference',
    })
  })

  it('returns incomplete when a shared profile is dangling', () => {
    const source: SaveMethodDcSource = {
      kind: 'ability',
      reference: { kind: 'shared', entryId: 'missing' },
      proficient: true,
    }
    expect(resolveSaveDc(source, { abilityScores: { int: 16 }, proficiencyBonus: 2 })).toEqual({
      status: 'incomplete',
      missing: 'spellcasting-reference',
    })
  })
})
