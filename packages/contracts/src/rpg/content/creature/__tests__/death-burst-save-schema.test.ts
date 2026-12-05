import { describe, expect, it } from 'vitest'
import { expectTypeOf } from 'vitest'
import type { z } from 'zod'

import {
  classifyMonsterTraitDraftRow,
  createMonsterInputSchema,
  monsterBodyDraftSchema,
} from '../../monster'
import { compileOverlayPolicy } from '../../lib/system-overlay/compile-policy'
import { collectSchemaCollections } from '../../lib/system-overlay/schema-tree'
import { registerSaveMechanicalDescriptors } from '../../lib/resolution/envelope-save/save-mechanical-descriptors-registration'
import { MONSTER_TEST_BODY } from '../../monster/__tests__/fixtures/test-fixtures'

import { defaultCreatureTraitPresetConfig } from '../trait-presets/default-creature-trait-preset-config'
import {
  deathBurstDraftSchema,
  deathBurstSchema,
} from '../trait-presets/trait-preset-config-schemas'
import { monsterPresetTraitDraftSchema } from '../trait-presets/trait-preset-schema'

type DeathBurstPublish = z.infer<typeof deathBurstSchema>

registerSaveMechanicalDescriptors()

describe('death burst envelope resolution', () => {
  it('rejects legacy bare dc resolution bodies at publish', () => {
    const legacy = {
      id: 'burst',
      definitionId: 'death-burst' as const,
      resolution: {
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

  it('preserves catalog-facing death burst defaults on resolution, not legacy save', () => {
    const defaults = defaultCreatureTraitPresetConfig('death-burst')
    expect(defaults).not.toHaveProperty('save')
    expect(defaults).toHaveProperty('resolution')
    expect(
      deathBurstDraftSchema.safeParse({ id: 'burst', definitionId: 'death-burst', ...defaults })
        .success,
    ).toBe(true)
  })

  it('classifies death burst while failed-save damage is in progress', () => {
    const defaults = defaultCreatureTraitPresetConfig('death-burst')
    const effectId = 'opaque-damage'
    const row = {
      id: 'burst',
      definitionId: 'death-burst' as const,
      ...defaults,
      resolution: {
        ...(defaults && typeof defaults.resolution === 'object' ? defaults.resolution : {}),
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

  it('reports death-burst targeting violations on resolution paths at publish', () => {
    const parsed = createMonsterInputSchema.safeParse({
      slug: 'burst-targeting',
      ...MONSTER_TEST_BODY,
      traits: [
        {
          id: 'burst',
          definitionId: 'death-burst' as const,
          resolution: {
            selectionMode: 'targets' as const,
            target: {
              count: 1,
              kind: 'creature' as const,
              proximity: { kind: 'reach' as const },
            },
            method: {
              kind: 'saving-throw' as const,
              ability: 'dex' as const,
              dcSource: { kind: 'fixed' as const, dc: 11 },
            },
            areaOfEffect: { shape: 'emanation', radius: { value: 10, unit: 'ft' } },
            effects: [
              {
                id: 'fire',
                kind: 'damage' as const,
                roll: { dice: { count: 2, faces: 6 } },
                damageType: 'fire',
              },
            ],
            outcomes: [
              {
                result: 'failed-save' as const,
                effects: [{ kind: 'effect-reference' as const, effectId: 'fire', amount: 'full' }],
              },
              {
                result: 'successful-save' as const,
                effects: [{ kind: 'effect-reference' as const, effectId: 'fire', amount: 'half' }],
              },
            ],
          },
        },
      ],
    })
    expect(parsed.success).toBe(false)
    if (parsed.success) return
    expect(
      parsed.error.issues.some(
        (issue) => issue.path.join('.') === 'traits.0.resolution.selectionMode',
      ),
    ).toBe(true)
    expect(
      parsed.error.issues.every((issue) => !issue.path.join('.').includes('resolution.resolution')),
    ).toBe(true)
  })

  it('registers death-burst draft resolution effects for overlay identity edits', () => {
    const compiled = compileOverlayPolicy(monsterBodyDraftSchema)
    expect(compiled.ok).toBe(true)
    if (!compiled.ok) return
    const collections = collectSchemaCollections(monsterBodyDraftSchema)
    expect(collections.map((entry) => entry.path)).toContain(
      'traits[]{definitionId=death-burst}.resolution.effects',
    )
  })

  it('does not assign legacy bare dc shapes at the type level', () => {
    expectTypeOf<{ saveAbility: 'dex'; dc: number }>().not.toMatchTypeOf<
      NonNullable<DeathBurstPublish['resolution']>
    >()
  })
})
