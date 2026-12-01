import { describe, expect, it } from 'vitest'
import { expectTypeOf } from 'vitest'
import type { z } from 'zod'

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

  it('does not assign legacy bare dc shapes at the type level', () => {
    expectTypeOf<{ saveAbility: 'dex'; dc: number }>().not.toMatchTypeOf<
      NonNullable<DeathBurstPublish['save']>
    >()
  })
})
