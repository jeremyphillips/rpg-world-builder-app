import { describe, expect, it } from 'vitest'

import type { SaveMethodDcSource } from '../../../content/lib/saving-throw/schema'
import { formatSaveDcDisplay, saveDcStatBlockLeadFragment } from '../save-dc/format-save-dc-display'

describe('formatSaveDcDisplay', () => {
  it('resolves a fixed DC without context', () => {
    const source: SaveMethodDcSource = { kind: 'fixed', dc: 15 }
    expect(formatSaveDcDisplay(source, {})).toEqual({
      kind: 'resolved',
      text: 'DC 15',
      value: 15,
    })
  })

  it('returns symbolic formula when ability scores are missing on species-style context', () => {
    const source: SaveMethodDcSource = {
      kind: 'ability',
      reference: { kind: 'ability', ability: 'con' },
      proficient: true,
    }
    expect(formatSaveDcDisplay(source, {})).toEqual({
      kind: 'symbolic',
      text: 'DC 8 + CON mod + PB',
      missing: 'ability-score',
    })
  })

  it('omits PB from symbolic formula when proficiency is not included', () => {
    const source: SaveMethodDcSource = {
      kind: 'ability',
      reference: { kind: 'ability', ability: 'con' },
      proficient: false,
    }
    expect(formatSaveDcDisplay(source, {})).toEqual({
      kind: 'symbolic',
      text: 'DC 8 + CON mod',
      missing: 'ability-score',
    })
  })

  it('resolves ability DC when character preview context is present', () => {
    const source: SaveMethodDcSource = {
      kind: 'ability',
      reference: { kind: 'ability', ability: 'con' },
      proficient: true,
    }
    expect(
      formatSaveDcDisplay(source, {
        abilityScores: { con: 13 },
        proficiencyBonus: 2,
      }),
    ).toEqual({
      kind: 'resolved',
      text: 'DC 11',
      value: 11,
    })
  })

  it('maps invalid partial dcSource to unavailable', () => {
    expect(formatSaveDcDisplay(undefined, {})).toEqual({
      kind: 'unavailable',
      reason: 'invalid-config',
    })
    expect(formatSaveDcDisplay({ kind: 'fixed' } as SaveMethodDcSource, {})).toEqual({
      kind: 'unavailable',
      reason: 'invalid-config',
    })
  })
})

describe('saveDcStatBlockLeadFragment', () => {
  it('strips the DC prefix for symbolic formulas', () => {
    const display = formatSaveDcDisplay(
      {
        kind: 'ability',
        reference: { kind: 'ability', ability: 'con' },
        proficient: true,
      },
      {},
    )
    expect(saveDcStatBlockLeadFragment(display)).toBe('8 + CON mod + PB')
  })
})
