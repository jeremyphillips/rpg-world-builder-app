import { describe, expect, it } from 'vitest'
import { expectTypeOf } from 'vitest'
import type { z } from 'zod'

import { classifyMonsterTraitDraftRow } from '../monster'

import { defaultCreatureTraitPresetConfig } from './default-creature-trait-preset-config'
import { deathBurstDraftSchema, deathBurstSchema } from './trait-preset-config-schemas'
import { monsterPresetTraitDraftSchema } from './trait-preset-schema'

type DeathBurstPublish = z.infer<typeof deathBurstSchema>

describe('death burst envelope save', () => {
  it('rejects legacy bare dc save bodies at publish', () => {
    const legacy = {
      id: 'burst',
      definitionId: 'death-burst' as const,
      save: {
        saveAbility: 'dex',
        dc: 11,
        areaOfEffect: { shape: 'emanation', radius: { value: 10, unit: 'ft' } },
        effects: [
          {
            id: 'fire',
            kind: 'damage',
            roll: { dice: { count: 2, faces: 6 } },
            damageType: 'fire',
          },
        ],
        outcomes: [
          {
            result: 'failed-save',
            effects: [{ kind: 'effect-reference', effectId: 'fire', amount: 'full' }],
          },
          {
            result: 'successful-save',
            effects: [{ kind: 'effect-reference', effectId: 'fire', amount: 'half' }],
          },
        ],
      },
    }
    expect(deathBurstSchema.safeParse(legacy).success).toBe(false)
  })

  it('parses acquisition defaults into the preset draft union', () => {
    const row = {
      id: 'burst',
      definitionId: 'death-burst' as const,
      ...defaultCreatureTraitPresetConfig('death-burst'),
    }
    expect(deathBurstDraftSchema.safeParse(row).success).toBe(true)
    expect(monsterPresetTraitDraftSchema.safeParse(row).success).toBe(true)
  })

  it('classifies death burst while failed-save damage is in progress', () => {
    const defaults = defaultCreatureTraitPresetConfig('death-burst')
    const effectId = 'opaque-damage'
    const row = {
      id: 'burst',
      definitionId: 'death-burst' as const,
      ...defaults,
      save: {
        ...defaults?.save,
        effects: [{ id: effectId, kind: 'damage', roll: { dice: { count: 1, faces: 6 } } }],
        outcomes: [
          {
            result: 'failed-save',
            effects: [{ kind: 'effect-reference', effectId, amount: 'full' }],
          },
          {
            result: 'successful-save',
            effects: [{ kind: 'effect-reference', effectId, amount: 'none' }],
          },
        ],
      },
    }
    const parsed = monsterPresetTraitDraftSchema.safeParse(row)
    expect(parsed.success).toBe(true)
    expect(classifyMonsterTraitDraftRow(row).status).toBe('facing')
  })

  it('does not assign legacy bare dc shapes at the type level', () => {
    expectTypeOf<{ saveAbility: 'dex'; dc: number }>().not.toMatchTypeOf<
      NonNullable<DeathBurstPublish['save']>
    >()
  })
})
