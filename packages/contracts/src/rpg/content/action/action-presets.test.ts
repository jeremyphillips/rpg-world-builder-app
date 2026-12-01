import { describe, expect, it } from 'vitest'

import '../mechanical-definition-registrations'
import { ACTION_VOCABULARY_ENTRIES } from '../../vocab/action/action-vocabulary'
import { RESOLUTION_PRIMARY_DAMAGE_EFFECT_ID } from '../lib/resolution/schema'
import { getFlatRecognizedPreset } from '../preset-family/mechanical-definition-registry'
import { getPresetFamily } from '../preset-family/mechanical-definition-registry'
import { CONSTRICT_RESOLUTION } from './action-presets'

describe('action preset registry invariants', () => {
  it('never registers natural attack presets on core vocabulary groups', () => {
    const family = getPresetFamily('monster-action', 'natural-weapon', 'natural-attack')
    expect(family).toBeDefined()
    for (const preset of family?.presets ?? []) {
      expect(
        ACTION_VOCABULARY_ENTRIES[preset.id as keyof typeof ACTION_VOCABULARY_ENTRIES].group,
      ).not.toBe('core')
    }
  })

  it('gives rend the claw form via registered publish config', () => {
    const family = getPresetFamily('monster-action', 'natural-weapon', 'natural-attack')
    const rend = family?.presets.find((row) => row.id === 'rend')
    expect(rend?.publishConfig.form).toBe('claw')
    expect(ACTION_VOCABULARY_ENTRIES.rend.naturalForm).toBe('claw')
  })

  it('stamps breath weapon family presets with a default dc source', () => {
    const family = getPresetFamily('monster-action', 'save', 'breath-weapon')
    expect(family?.presets.map((row) => row.id)).toEqual([
      'fire-breath',
      'lightning-breath',
      'acid-breath',
      'cold-breath',
      'poison-breath',
      'steam-breath',
      'blinding-breath',
      'petrifying-breath',
      'sleep-breath',
      'paralyzing-breath',
      'repulsion-breath',
      'slowing-breath',
      'weakening-breath',
    ])
    const fireBreath = family?.presets.find((row) => row.id === 'fire-breath')
    const method = fireBreath?.publishConfig.resolution as {
      method: { dcSource: { kind: string; ability: string; proficient: boolean } }
    }
    expect(method.method.dcSource).toEqual({
      kind: 'ability',
      ability: 'con',
      proficient: true,
    })
    const sleepBreath = family?.presets.find((row) => row.id === 'sleep-breath')
    expect(sleepBreath?.publishConfig).toMatchObject({
      description:
        'Taking damage ends the effect on a target. As an action, an ally within 5 feet of a target can wake the target.',
    })
    expect(sleepBreath?.description).toBe(
      'Exhale soporific gas in a cone; CON save with repeat saves.',
    )
    const coldBreath = family?.presets.find((row) => row.id === 'cold-breath')
    expect(coldBreath?.searchTerms).toEqual(expect.arrayContaining(['frost breath', 'frost']))
  })

  it('links registered damage resolutions with opaque ids and explicit success amounts', () => {
    const breathFamily = getPresetFamily('monster-action', 'save', 'breath-weapon')
    const fireBreath = breathFamily?.presets.find((row) => row.id === 'fire-breath')
    const breathResolution = fireBreath?.publishConfig.resolution as
      | { effects: { id: string }[]; outcomes: unknown[] }
      | undefined
    const constrict = getFlatRecognizedPreset('monster-action', 'save', 'constrict')
    const breathId = breathResolution?.effects[0]?.id
    const constrictId = CONSTRICT_RESOLUTION.effects[0]?.id
    expect(breathId).toBeTruthy()
    expect(constrictId).toBeTruthy()
    expect(breathId).not.toBe(RESOLUTION_PRIMARY_DAMAGE_EFFECT_ID)
    expect(constrictId).not.toBe(RESOLUTION_PRIMARY_DAMAGE_EFFECT_ID)
    expect(breathResolution?.outcomes).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          result: 'successful-save',
          effects: [expect.objectContaining({ effectId: breathId, amount: 'half' })],
        }),
      ]),
    )
    expect(CONSTRICT_RESOLUTION.outcomes).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          result: 'successful-save',
          effects: [expect.objectContaining({ effectId: constrictId, amount: 'none' })],
        }),
      ]),
    )
    expect(constrict?.publishConfig.resolution).toEqual(CONSTRICT_RESOLUTION)
  })
})
