import { describe, expect, expectTypeOf, it } from 'vitest'

import {
  createMonsterInputSchema,
  LEAP_DISTANCE_EXCEEDS_MOVEMENT_MESSAGE,
  monsterActionDraftSchema,
  monsterActionSchema,
  monsterBonusActionDraftSchema,
  monsterBonusActionSchema,
  monsterReactionDraftSchema,
  monsterReactionSchema,
  type MonsterReaction,
} from '../../../../monster'
import { monsterActionPlacementMessage } from '../../section-placement'
import { MONSTER_TEST_INPUT } from '../../../__tests__/fixtures/test-fixtures'

describe('monsterActionSchema', () => {
  it('allows weapon actions without a name', () => {
    expect(
      monsterActionSchema.parse({
        id: 'dagger',
        kind: 'weapon',
        equipmentEntryId: 'dagger',
      }).name,
    ).toBeUndefined()
  })

  it('keeps a partial weapon damage override on drafts and rejects it when published', () => {
    const partial = {
      id: 'shot',
      kind: 'weapon' as const,
      equipmentEntryId: 'bow',
      damage: { dice: { count: 2 } },
    }
    expect(monsterActionDraftSchema.parse(partial)).toMatchObject({
      damage: { dice: { count: 2 } },
    })
    expect(monsterActionDraftSchema.parse({ ...partial, damage: {} })).toMatchObject({
      damage: {},
    })
    expect(monsterActionSchema.safeParse(partial).success).toBe(false)
    expect(
      monsterActionSchema.safeParse({
        ...partial,
        damage: { dice: { count: 2, faces: 6 } },
      }).success,
    ).toBe(true)
  })

  it('requires a name for natural weapons that have no preset', () => {
    const natural = {
      id: 'claw',
      kind: 'natural-weapon' as const,
      mode: 'melee' as const,
      properties: [],
      damage: { dice: { count: 1, faces: 4 } },
      damageType: 'slashing',
    }
    expect(monsterActionSchema.safeParse(natural).success).toBe(true)
    const published = createMonsterInputSchema.safeParse({
      ...MONSTER_TEST_INPUT,
      actions: [natural],
    })
    expect(published.success).toBe(false)
    expect(published.error?.issues.some((issue) => issue.message === 'Name is required.')).toBe(
      true,
    )
    expect(
      createMonsterInputSchema.safeParse({
        ...MONSTER_TEST_INPUT,
        actions: [{ ...natural, recognizedPresetId: 'claw' }],
      }).success,
    ).toBe(true)
  })

  it('stores a parry bonus without a trigger and requires it when published', () => {
    expect(
      monsterReactionDraftSchema.parse({
        id: 'parry',
        kind: 'parry',
        name: 'Parry',
        acBonus: 2,
      }),
    ).not.toHaveProperty('trigger')
    expect(
      monsterReactionSchema.safeParse({ id: 'parry', kind: 'parry', name: 'Parry' }).success,
    ).toBe(false)
    expect(
      monsterReactionSchema.safeParse({
        id: 'parry',
        kind: 'parry',
        name: 'Parry',
        acBonus: 11,
      }).success,
    ).toBe(false)
    expect(
      monsterReactionSchema.safeParse({ id: 'parry', kind: 'weapon', equipmentEntryId: 'sword' })
        .success,
    ).toBe(false)
  })

  it('parses reaction triggers on reactions only', () => {
    const reaction = monsterReactionSchema.parse({
      id: 'parry',
      kind: 'custom',
      name: 'Parry',
      description: '<p>Adds 2 to AC.</p>',
      trigger: { text: 'When hit' },
    })
    expect(reaction.kind === 'custom' ? reaction.trigger : undefined).toEqual({ text: 'When hit' })
  })

  it('keeps special reaction rules text optional when a saving throw can stand alone', () => {
    expectTypeOf<Extract<MonsterReaction, { kind: 'custom' }>['description']>().toEqualTypeOf<
      string | undefined
    >()
  })

  it('keeps partial limited use on drafts and accepts published values', () => {
    const partial = {
      id: 'breath',
      kind: 'custom' as const,
      limitedUse: { kind: 'recharge' as const },
    }
    expect(monsterActionDraftSchema.safeParse(partial).success).toBe(true)
    expect(monsterActionSchema.safeParse(partial).success).toBe(false)
    const published = monsterActionSchema.parse({
      id: 'breath',
      kind: 'custom',
      name: 'Breath',
      description: '<p>Exhales.</p>',
      limitedUse: { kind: 'recharge', minRoll: 5 },
    })
    expect(monsterActionDraftSchema.parse(published)).toMatchObject(published)
  })

  it('defaults published ability-source proficiency when omitted', () => {
    const attack = {
      id: 'slash',
      kind: 'attack' as const,
      name: 'Slash',
      bonusSource: { reference: { kind: 'ability' as const, ability: 'str' as const } },
      modes: ['melee' as const],
      damage: { dice: { count: 1, faces: 8 } },
      damageType: 'slashing',
    }
    const publishedAttack = monsterActionSchema.parse(attack)
    expect(
      publishedAttack.kind === 'attack' ? publishedAttack.bonusSource : undefined,
    ).toMatchObject({ proficient: true, reference: { kind: 'ability', ability: 'str' } })
    const draftWithBonus = monsterActionDraftSchema.parse({
      id: 'slash',
      kind: 'attack',
      bonusSource: { reference: { kind: 'ability', ability: 'str' } },
    })
    expect(draftWithBonus.kind === 'attack' ? draftWithBonus.bonusSource : undefined).toMatchObject(
      { reference: { kind: 'ability', ability: 'str' } },
    )
    const draftNoBonus = monsterActionDraftSchema.parse({ id: 'slash', kind: 'attack' })
    expect(draftNoBonus.kind === 'attack' ? draftNoBonus.bonusSource : undefined).toBeUndefined()
  })

  it('requires published attack damage and allows drafts to omit it', () => {
    const attack = {
      id: 'slash',
      kind: 'attack' as const,
      name: 'Slash',
      bonusSource: {
        reference: { kind: 'ability' as const, ability: 'str' as const },
        proficient: true,
      },
      modes: ['melee' as const],
      damage: { dice: { count: 1, faces: 8 } },
      damageType: 'slashing',
    }
    expect(monsterActionSchema.safeParse(attack).success).toBe(true)
    const { damage: _damage, damageType: _damageType, ...withoutDamage } = attack
    expect(monsterActionSchema.safeParse(withoutDamage).success).toBe(false)
    expect(monsterActionDraftSchema.safeParse(withoutDamage).success).toBe(true)
  })

  it('uses the same keys for published and draft variants', () => {
    const keys = (schema: { options: readonly { shape: object }[] }) =>
      schema.options.map((option) => Object.keys(option.shape).sort())
    expect(keys(monsterActionDraftSchema)).toEqual(keys(monsterActionSchema))
    const reactionOptions = (schema: object) =>
      keys(schema as { options: readonly { shape: object }[] })
    expect(reactionOptions(monsterReactionDraftSchema)).toEqual(
      reactionOptions(monsterReactionSchema),
    )
  })
})

describe('monsterBonusActionSchema', () => {
  it('requires jump distance to exceed movement spent', () => {
    const leap = {
      id: 'leap',
      kind: 'leap' as const,
      name: 'Leap',
      distanceFeet: 30,
      movementFeet: 10,
    }
    expect(monsterBonusActionSchema.parse(leap)).toMatchObject(leap)
    expect(
      monsterBonusActionSchema.parse({ ...leap, distanceFeet: 300, movementFeet: 299 }),
    ).toMatchObject({
      distanceFeet: 300,
      movementFeet: 299,
    })
    for (const pair of [
      { distanceFeet: 10, movementFeet: 10 },
      { distanceFeet: 10, movementFeet: 30 },
      { distanceFeet: 30, movementFeet: 30 },
    ]) {
      const parsed = monsterBonusActionSchema.safeParse({ ...leap, ...pair })
      expect(parsed.success).toBe(false)
      if (!parsed.success) {
        expect(
          parsed.error.issues.some(
            (issue) =>
              issue.message === LEAP_DISTANCE_EXCEEDS_MOVEMENT_MESSAGE &&
              issue.path.at(-1) === 'distanceFeet',
          ),
        ).toBe(true)
      }
    }
    expect(
      monsterBonusActionDraftSchema.safeParse({ ...leap, movementFeet: undefined }).success,
    ).toBe(true)
    expect(monsterBonusActionSchema.safeParse({ ...leap, distanceFeet: 301 }).success).toBe(false)
    expect(monsterBonusActionSchema.safeParse({ ...leap, movementFeet: 300 }).success).toBe(false)
    expect(
      monsterBonusActionSchema.safeParse({ ...leap, distanceFeet: 40, movementFeet: 35 }).success,
    ).toBe(true)
  })

  it('publishes a leap and a self teleport and rejects them on other sections', () => {
    expect(
      monsterBonusActionSchema.parse({
        id: 'leap',
        kind: 'leap',
        name: 'Leap',
        distanceFeet: 30,
        movementFeet: 10,
      }),
    ).toMatchObject({ distanceFeet: 30, movementFeet: 10 })
    expect(
      monsterBonusActionSchema.parse({
        id: 'teleport',
        kind: 'teleport',
        name: 'Teleport',
        distanceFeet: 120,
        limitedUse: { kind: 'recharge', minRoll: 5 },
      }),
    ).toMatchObject({ distanceFeet: 120 })
    expect(monsterActionSchema.safeParse({ id: 'leap', kind: 'leap', name: 'Leap' }).success).toBe(
      false,
    )
    const leapOnActions = monsterActionSchema.safeParse({ id: 'leap', kind: 'leap', name: 'Leap' })
    expect(
      leapOnActions.error?.issues.some(
        (issue) => issue.message === monsterActionPlacementMessage('leap', 'actions'),
      ),
    ).toBe(true)
    expect(
      monsterBonusActionDraftSchema.parse({ id: 'leap', kind: 'leap', name: 'Leap' }),
    ).toMatchObject({ kind: 'leap' })
    expect(
      monsterBonusActionSchema.safeParse({
        id: 'leap',
        kind: 'leap',
        name: 'Leap',
        distanceFeet: 7,
        movementFeet: 200,
      }).success,
    ).toBe(false)
    expect(
      monsterBonusActionSchema.safeParse({
        id: 'leap',
        kind: 'leap',
        name: 'Leap',
        distanceFeet: 0,
        movementFeet: 10,
      }).success,
    ).toBe(false)
  })

  it('requires within distance when the passenger disclosure is open', () => {
    expect(
      monsterBonusActionSchema.safeParse({
        id: 'teleport',
        kind: 'teleport',
        name: 'Teleport',
        distanceFeet: 60,
        passenger: { withinFeet: 10 },
      }).success,
    ).toBe(true)
    expect(
      monsterBonusActionSchema.safeParse({
        id: 'teleport',
        kind: 'teleport',
        name: 'Teleport',
        distanceFeet: 60,
        passenger: {},
      }).success,
    ).toBe(false)
    const balor = monsterBonusActionSchema.parse({
      id: 'teleport',
      kind: 'teleport',
      name: 'Teleport',
      distanceFeet: 60,
      passenger: {
        withinFeet: 10,
        requirements: [{ kind: 'willing' }, { kind: 'written', text: 'that is a demon' }],
      },
    })
    expect(balor.kind === 'teleport' && balor.passenger).toEqual({
      withinFeet: 10,
      requirements: [{ kind: 'willing' }, { kind: 'written', text: 'that is a demon' }],
    })
  })

  it('requires a combination only when two standard actions are selected', () => {
    expect(
      monsterBonusActionSchema.parse({
        id: 'hide',
        kind: 'take-actions',
        name: 'Shadow Stealth',
        standardActions: ['hide'],
        restriction: 'While in Dim Light or darkness',
      }),
    ).not.toHaveProperty('combination')
    expect(
      monsterBonusActionSchema.safeParse({
        id: 'cunning',
        kind: 'take-actions',
        name: 'Cunning Action',
        standardActions: ['dash', 'disengage', 'hide'],
      }).success,
    ).toBe(false)
    const cunning = monsterBonusActionSchema.parse({
      id: 'cunning',
      kind: 'take-actions',
      name: 'Cunning Action',
      standardActions: ['dash', 'disengage', 'hide'],
      combination: 'one',
    })
    expect(cunning.kind === 'take-actions' && cunning.combination).toBe('one')
    expect(
      monsterBonusActionSchema.safeParse({
        id: 'empty',
        kind: 'take-actions',
        name: 'Nimble Escape',
        standardActions: [],
      }).success,
    ).toBe(false)
  })
})

describe('monsterActionDraftSchema', () => {
  it('keeps partial damage dice that publish rejects', () => {
    const partial = {
      id: 'claw',
      kind: 'natural-weapon',
      name: 'Claw',
      damage: { dice: { count: 1 } },
    }
    expect(monsterActionDraftSchema.safeParse(partial).success).toBe(true)
    expect(monsterActionSchema.safeParse(partial).success).toBe(false)
  })
})
