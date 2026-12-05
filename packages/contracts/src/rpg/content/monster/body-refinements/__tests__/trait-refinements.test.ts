import { describe, expect, it } from 'vitest'

import {
  createMonsterDraftInputSchema,
  createMonsterInputSchema,
  type CreateMonsterInput,
} from '../../../monster'
import { registerSaveMechanicalDescriptors } from '../../../lib/resolution/envelope-save/save-mechanical-descriptors-registration'
import { MONSTER_TEST_BODY, SPELLCASTING_ACTION } from '../../__tests__/fixtures/test-fixtures'

registerSaveMechanicalDescriptors()

describe('monster trait refinements', () => {
  it('rejects a second copy of the same trait preset on publish and draft', () => {
    const traits = [
      { id: 'pack-1', definitionId: 'pack-tactics' as const },
      { id: 'pack-2', definitionId: 'pack-tactics' as const },
    ]
    expect(
      createMonsterInputSchema.safeParse({ slug: 'dup-preset', ...MONSTER_TEST_BODY, traits })
        .success,
    ).toBe(false)
    expect(
      createMonsterDraftInputSchema.safeParse({ slug: 'dup-preset', ...MONSTER_TEST_BODY, traits })
        .success,
    ).toBe(false)
  })

  it('publishes one regeneration preset', () => {
    expect(
      createMonsterInputSchema.safeParse({
        slug: 'two-regeneration',
        ...MONSTER_TEST_BODY,
        traits: [
          { id: 'regen', definitionId: 'regeneration', hitPoints: 10 },
          {
            id: 'regen-2',
            definitionId: 'regeneration',
            hitPoints: 15,
            regeneratesAtZeroHp: true,
            interruptedByDamageTypes: ['acid', 'fire'],
          },
        ],
      }).success,
    ).toBe(false)
    expect(
      createMonsterInputSchema.safeParse({
        slug: 'regen-halt-id',
        ...MONSTER_TEST_BODY,
        traits: [{ id: 'halt', definitionId: 'regeneration-halt', hitPoints: 15 }],
      }).success,
    ).toBe(false)
    expect(
      createMonsterInputSchema.safeParse({
        slug: 'regen-too-high',
        ...MONSTER_TEST_BODY,
        traits: [{ id: 'regen', definitionId: 'regeneration', hitPoints: 31 }],
      }).success,
    ).toBe(false)
    const troll = createMonsterInputSchema.safeParse({
      slug: 'troll',
      ...MONSTER_TEST_BODY,
      traits: [
        {
          id: 'regen',
          definitionId: 'regeneration',
          hitPoints: 15,
          regeneratesAtZeroHp: true,
          interruptedByDamageTypes: ['acid', 'fire'],
        },
      ],
    })
    expect(troll.success).toBe(true)
    if (troll.success) {
      const data = troll.data as CreateMonsterInput
      expect(data.traits[0]).toMatchObject({
        definitionId: 'regeneration',
        hitPoints: 15,
        regeneratesAtZeroHp: true,
        interruptedByDamageTypes: ['acid', 'fire'],
      })
    }
    const defaults = createMonsterInputSchema.safeParse({
      slug: 'oni',
      ...MONSTER_TEST_BODY,
      traits: [{ id: 'regen', definitionId: 'regeneration', hitPoints: 10 }],
    })
    expect(defaults.success).toBe(true)
    if (defaults.success) {
      const data = defaults.data as CreateMonsterInput
      expect(data.traits[0]).toMatchObject({
        hitPoints: 10,
        regeneratesAtZeroHp: false,
        interruptedByDamageTypes: [],
      })
    }
    expect(
      createMonsterDraftInputSchema.safeParse({
        slug: 'draft-regen',
        ...MONSTER_TEST_BODY,
        traits: [{ id: 'regen', definitionId: 'regeneration' }],
      }).success,
    ).toBe(true)
  })

  it('publishes a hold-breath preset', () => {
    const held = createMonsterInputSchema.safeParse({
      slug: 'hold',
      ...MONSTER_TEST_BODY,
      traits: [{ id: 'breath', definitionId: 'hold-breath', count: 60, unit: 'minute' }],
    })
    expect(held.success).toBe(true)
    if (held.success) {
      const data = held.data as CreateMonsterInput
      expect(data.traits[0]).toMatchObject({ count: 1, unit: 'hour' })
    }
  })

  it('publishes a standing-leap preset', () => {
    expect(
      createMonsterInputSchema.safeParse({
        slug: 'leap',
        ...MONSTER_TEST_BODY,
        traits: [{ id: 'leap', definitionId: 'standing-leap', longJump: 15 }],
      }).success,
    ).toBe(true)
  })

  it('publishes a water-breathing preset', () => {
    expect(
      createMonsterInputSchema.safeParse({
        slug: 'partial-water',
        ...MONSTER_TEST_BODY,
        traits: [{ id: 'water', definitionId: 'water-breathing', outsideWaterBreathAmount: 1 }],
      }).success,
    ).toBe(false)
    expect(
      createMonsterDraftInputSchema.safeParse({
        slug: 'partial-water',
        ...MONSTER_TEST_BODY,
        traits: [{ id: 'water', definitionId: 'water-breathing', outsideWaterBreathAmount: 1 }],
      }).success,
    ).toBe(true)
  })

  it('publishes a pack-tactics preset', () => {
    const stripped = createMonsterInputSchema.safeParse({
      slug: 'pack-fields',
      ...MONSTER_TEST_BODY,
      traits: [{ id: 'pack', definitionId: 'pack-tactics', uses: 3 }],
    })
    expect(stripped.success).toBe(true)
    if (stripped.success) {
      const data = stripped.data as CreateMonsterInput
      expect(data.traits[0]).not.toHaveProperty('uses')
    }
  })

  it('publishes a bloodied-fury preset', () => {
    const fury = createMonsterInputSchema.safeParse({
      slug: 'boar',
      ...MONSTER_TEST_BODY,
      traits: [{ id: 'fury', definitionId: 'bloodied-fury', attackScope: 'any' }],
    })
    expect(fury.success).toBe(true)
  })

  it('publishes a berserk preset', () => {
    const calm = createMonsterInputSchema.safeParse({
      slug: 'clay',
      ...MONSTER_TEST_BODY,
      traits: [{ id: 'berserk', definitionId: 'berserk' }],
    })
    expect(calm.success).toBe(true)
    if (calm.success) {
      const data = calm.data as CreateMonsterInput
      expect(data.traits[0]).toMatchObject({ canBeCalmed: false })
    }
  })

  it('publishes an ethereal-sight preset', () => {
    expect(
      createMonsterInputSchema.safeParse({
        slug: 'sight',
        ...MONSTER_TEST_BODY,
        traits: [{ id: 'sight', definitionId: 'ethereal-sight' }],
      }).success,
    ).toBe(false)
    expect(
      createMonsterDraftInputSchema.safeParse({
        slug: 'sight',
        ...MONSTER_TEST_BODY,
        traits: [{ id: 'sight', definitionId: 'ethereal-sight' }],
      }).success,
    ).toBe(true)
  })

  it('publishes a stench preset', () => {
    expect(
      createMonsterInputSchema.safeParse({
        slug: 'dc',
        ...MONSTER_TEST_BODY,
        traits: [
          {
            id: 'stench',
            definitionId: 'stench',
            method: {
              kind: 'saving-throw',
              ability: 'con',
              dcSource: { kind: 'fixed', dc: 41 },
            },
            radius: 5,
          },
        ],
      }).success,
    ).toBe(false)
    expect(
      createMonsterInputSchema.safeParse({
        slug: 'radius',
        ...MONSTER_TEST_BODY,
        traits: [
          {
            id: 'stench',
            definitionId: 'stench',
            method: {
              kind: 'saving-throw',
              ability: 'con',
              dcSource: { kind: 'fixed', dc: 10 },
            },
            radius: 4,
          },
        ],
      }).success,
    ).toBe(false)
  })

  it('publishes a preset trait without a description and still requires custom prose', () => {
    expect(
      createMonsterInputSchema.safeParse({
        slug: 'preset-trait',
        ...MONSTER_TEST_BODY,
        traits: [{ id: 'pack', definitionId: 'pack-tactics' }],
      }).success,
    ).toBe(true)
    expect(
      createMonsterInputSchema.safeParse({
        slug: 'custom-trait',
        ...MONSTER_TEST_BODY,
        traits: [{ id: 'eldritch', name: 'Eldritch Restoration' }],
      }).success,
    ).toBe(false)
    expect(
      createMonsterInputSchema.safeParse({
        slug: 'swarm-climb',
        ...MONSTER_TEST_BODY,
        name: 'Swarm of Insects',
        traits: [{ id: 'climb', definitionId: 'spider-climb' }],
      }).success,
    ).toBe(true)
  })

  it('rejects death-burst resolution linkage violations on publish', () => {
    const burst = {
      id: 'burst',
      definitionId: 'death-burst' as const,
      resolution: {
        selectionMode: 'self' as const,
        method: {
          kind: 'saving-throw' as const,
          ability: 'dex' as const,
          dcSource: { kind: 'fixed' as const, dc: 11 },
        },
        areaOfEffect: { shape: 'emanation', radius: { value: 10, unit: 'ft' } },
        effects: [
          {
            id: 'used',
            kind: 'damage' as const,
            roll: { dice: { count: 1, faces: 6 } },
            damageType: 'fire',
          },
          {
            id: 'orphan',
            kind: 'damage' as const,
            roll: { dice: { count: 1, faces: 6 } },
            damageType: 'cold',
          },
        ],
        outcomes: [
          {
            result: 'failed-save' as const,
            effects: [{ kind: 'effect-reference' as const, effectId: 'used', amount: 'half' }],
          },
          {
            result: 'successful-save' as const,
            effects: [{ kind: 'effect-reference' as const, effectId: 'orphan', amount: 'full' }],
          },
        ],
      },
    }
    const parsed = createMonsterInputSchema.safeParse({
      slug: 'burst-linkage',
      ...MONSTER_TEST_BODY,
      traits: [burst],
    })
    expect(parsed.success).toBe(false)
    if (parsed.success) return
    const messages = parsed.error.issues.map((issue) => issue.message)
    expect(messages).toContain('Each damage definition is referenced by the failed save.')
    expect(messages).toContain('Failed save damage is the full amount.')
    expect(messages).toContain('Successful save damage must match a failed-save damage definition.')
  })

  it('accepts a death-burst preset without resolution on publish and rejects an incomplete resolution object', () => {
    expect(
      createMonsterInputSchema.safeParse({
        slug: 'burst-lead-only',
        ...MONSTER_TEST_BODY,
        traits: [{ id: 'burst', definitionId: 'death-burst' }],
      }).success,
    ).toBe(true)
    expect(
      createMonsterDraftInputSchema.safeParse({
        slug: 'burst-draft',
        ...MONSTER_TEST_BODY,
        traits: [{ id: 'burst', definitionId: 'death-burst' }],
      }).success,
    ).toBe(true)
    expect(
      createMonsterInputSchema.safeParse({
        slug: 'burst-incomplete',
        ...MONSTER_TEST_BODY,
        traits: [
          {
            id: 'burst',
            definitionId: 'death-burst',
            resolution: { effects: [], outcomes: [] },
          },
        ],
      }).success,
    ).toBe(false)
    const magmin = createMonsterInputSchema.safeParse({
      slug: 'magmin',
      ...MONSTER_TEST_BODY,
      traits: [
        {
          id: 'burst',
          definitionId: 'death-burst',
          resolution: {
            selectionMode: 'self',
            method: {
              kind: 'saving-throw',
              ability: 'dex',
              dcSource: { kind: 'fixed', dc: 11 },
            },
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
        },
      ],
    })
    expect(magmin.success).toBe(true)
  })

  it('omits negateTriggeringDamage on publish when it is false', () => {
    const result = createMonsterInputSchema.safeParse({
      slug: 'golem',
      ...MONSTER_TEST_BODY,
      traits: [
        {
          id: 'absorb',
          definitionId: 'damage-absorption',
          damageTypeId: 'fire',
          negateTriggeringDamage: false,
        },
      ],
    })
    expect(result.success).toBe(true)
    if (result.success) {
      const trait = (result.data as CreateMonsterInput).traits[0] as Record<string, unknown>
      expect(trait).toMatchObject({ definitionId: 'damage-absorption', damageTypeId: 'fire' })
      expect(trait).not.toHaveProperty('negateTriggeringDamage')
    }
  })

  it('keeps negateTriggeringDamage on publish when negation is enabled', () => {
    const result = createMonsterInputSchema.safeParse({
      slug: 'clay-golem',
      ...MONSTER_TEST_BODY,
      traits: [
        {
          id: 'absorb',
          definitionId: 'damage-absorption',
          damageTypeId: 'acid',
          negateTriggeringDamage: true,
        },
      ],
    })
    expect(result.success).toBe(true)
    if (result.success) {
      expect((result.data as CreateMonsterInput).traits[0]).toMatchObject({
        definitionId: 'damage-absorption',
        damageTypeId: 'acid',
        negateTriggeringDamage: true,
      })
    }
  })

  it('rejects two damage-absorption presets that share the same damage type', () => {
    const traits = [
      { id: 'absorb-fire', definitionId: 'damage-absorption' as const, damageTypeId: 'fire' },
      { id: 'absorb-fire-2', definitionId: 'damage-absorption' as const, damageTypeId: 'fire' },
    ]
    const payload = { slug: 'dup-absorption', ...MONSTER_TEST_BODY, traits }
    expect(createMonsterInputSchema.safeParse(payload).success).toBe(false)
    expect(createMonsterDraftInputSchema.safeParse(payload).success).toBe(false)
  })

  it('publishes a kind:save authored trait and round-trips resolution', () => {
    const effectId = 'fire' as const
    const trait = {
      id: 'glare',
      kind: 'save' as const,
      name: 'Stone Glare',
      resolution: {
        selectionMode: 'targets' as const,
        target: { count: 1, kind: 'creature' as const, proximity: { kind: 'reach' as const } },
        method: {
          kind: 'saving-throw' as const,
          ability: 'con' as const,
          dcSource: { kind: 'fixed' as const, dc: 13 },
        },
        effects: [
          {
            id: effectId,
            kind: 'damage' as const,
            roll: { dice: { count: 2, faces: 6 } },
            damageType: 'fire' as const,
          },
        ],
        outcomes: [
          {
            result: 'failed-save' as const,
            effects: [{ kind: 'effect-reference' as const, effectId, amount: 'full' as const }],
          },
          {
            result: 'successful-save' as const,
            effects: [{ kind: 'effect-reference' as const, effectId, amount: 'half' as const }],
          },
        ],
      },
    }
    const parsed = createMonsterInputSchema.safeParse({
      slug: 'stone-glare',
      ...MONSTER_TEST_BODY,
      traits: [trait],
    })
    expect(parsed.success).toBe(true)
    if (!parsed.success) return
    const data = parsed.data as CreateMonsterInput
    expect(data.traits[0]).toMatchObject({
      kind: 'save',
      name: 'Stone Glare',
    })
  })

  it('rejects a save trait shared DC reference without a spellcasting source', () => {
    const messages = createMonsterInputSchema
      .safeParse({
        slug: 'save-trait-shared',
        ...MONSTER_TEST_BODY,
        traits: [
          {
            id: 'glare',
            kind: 'save',
            name: 'Fell Glare',
            resolution: {
              selectionMode: 'self',
              method: {
                kind: 'saving-throw',
                ability: 'wis',
                dcSource: {
                  kind: 'ability',
                  reference: { kind: 'shared', entryId: 'spellcasting' },
                  proficient: true,
                },
              },
              effects: [],
              outcomes: [
                { result: 'failed-save', effects: [] },
                { result: 'successful-save', effects: [] },
              ],
            },
          },
        ],
      })
      .error?.issues.map((issue) => issue.message)
    expect(messages).toContain(
      'Shared spellcasting must use another spell entry that has its own ability.',
    )
  })

  it('does not reject stench shared DC when the spellcasting source exists', () => {
    const result = createMonsterInputSchema.safeParse({
      slug: 'stench-shared-ok',
      ...MONSTER_TEST_BODY,
      actions: [SPELLCASTING_ACTION],
      traits: [
        {
          id: 'stench',
          definitionId: 'stench',
          radius: 5,
          successImmunity: false,
          method: {
            kind: 'saving-throw',
            ability: 'con',
            dcSource: {
              kind: 'ability',
              reference: { kind: 'shared', entryId: 'spellcasting' },
              proficient: true,
            },
          },
        },
      ],
    })
    const messages = result.success ? [] : result.error.issues.map((issue) => issue.message)
    expect(messages).not.toContain(
      'Shared spellcasting must use another spell entry that has its own ability.',
    )
    expect(result.success).toBe(true)
  })

  it('rejects duplicate trait ids on publish and draft', () => {
    const traits = [
      { id: 'pack', name: 'Pack', description: '<p>A</p>' },
      { id: 'pack', name: 'Pack again', description: '<p>B</p>' },
    ]
    expect(
      createMonsterInputSchema.safeParse({ slug: 'dup-traits', ...MONSTER_TEST_BODY, traits })
        .success,
    ).toBe(false)
    expect(
      createMonsterDraftInputSchema.safeParse({ slug: 'dup-traits', ...MONSTER_TEST_BODY, traits })
        .success,
    ).toBe(false)
  })
})
