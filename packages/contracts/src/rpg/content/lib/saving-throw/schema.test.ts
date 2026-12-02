import { describe, expect, it } from 'vitest'

import '../../mechanical-definition-registrations'
import { createMonsterInputSchema, monsterBodySchema } from '../../monster'
import {
  monsterActionDraftSchema,
  monsterActionSchema,
  SPECIAL_ACTION_RULES_TEXT_MESSAGE,
} from '../../monster/action/index'
import {
  MONSTER_FIXTURE_SPELLS,
  MONSTER_TEST_INPUT,
  issueMessages,
} from '../../monster/test-fixtures'
import { omitEmptySavingThrow, savingThrowEffectSchema } from './schema'

const save = {
  method: {
    kind: 'saving-throw' as const,
    ability: 'con' as const,
    dcSource: { kind: 'fixed' as const, dc: 14 },
  },
  targets: 'each creature in a 5-foot Emanation',
  failure: 'The target is cursed. Until the curse ends, it cannot heal.',
}

describe('savingThrowEffectSchema', () => {
  it('requires ability, DC, targets, and failure, and strips blank success', () => {
    expect(savingThrowEffectSchema.parse({ ...save, success: '   ' })).toEqual(save)
    expect(savingThrowEffectSchema.safeParse({ ...save, failure: '  ' }).success).toBe(false)
    expect(
      savingThrowEffectSchema.safeParse({
        ...save,
        method: { ...save.method, dcSource: { kind: 'fixed', dc: 1.5 } },
      }).success,
    ).toBe(false)
    expect(
      savingThrowEffectSchema.safeParse({
        ...save,
        method: { ...save.method, dcSource: { kind: 'fixed', dc: 41 } },
      }).success,
    ).toBe(false)
    expect(
      savingThrowEffectSchema.safeParse({
        ...save,
        method: { kind: 'saving-throw', ability: 'con' },
      }).success,
    ).toBe(false)
  })

  it('accepts ability DC references and rejects legacy spellcasting sources', () => {
    expect(
      savingThrowEffectSchema.parse({
        ...save,
        method: {
          kind: 'saving-throw',
          ability: 'con',
          dcSource: {
            kind: 'ability',
            reference: { kind: 'ability', ability: 'int' },
            proficient: true,
          },
        },
      }).method.dcSource,
    ).toEqual({
      kind: 'ability',
      reference: { kind: 'ability', ability: 'int' },
      proficient: true,
    })
    expect(
      savingThrowEffectSchema.safeParse({
        ...save,
        method: {
          kind: 'saving-throw',
          ability: 'con',
          dcSource: {
            kind: 'ability',
            reference: { kind: 'shared', entryId: 'cast' },
          },
        },
      }).success,
    ).toBe(true)
    expect(
      savingThrowEffectSchema.safeParse({
        ...save,
        method: {
          kind: 'saving-throw',
          ability: 'con',
          dcSource: { kind: 'spellcasting', castingAbility: { kind: 'shared', entryId: 'cast' } },
        },
      }).success,
    ).toBe(false)
  })
})

describe('omitEmptySavingThrow', () => {
  it('drops an empty object and keeps a partial draft', () => {
    expect(omitEmptySavingThrow({ targets: '  ', success: '' })).toBeUndefined()
    expect(
      omitEmptySavingThrow({ method: { kind: 'saving-throw', ability: 'wis' }, success: '  ' }),
    ).toEqual({ method: { kind: 'saving-throw', ability: 'wis' } })
  })
})

describe('special action rules text', () => {
  it('requires authored rules text when published and rejects legacy prose saves', () => {
    expect(
      monsterActionSchema.safeParse({
        id: 'note',
        kind: 'special',
        name: 'Note',
        description: '<p>It watches.</p>',
      }).success,
    ).toBe(true)
    expect(
      monsterActionSchema.safeParse({
        id: 'disrupt',
        kind: 'special',
        name: 'Disrupt Life',
        description: '<p></p>',
        savingThrow: { ...save, success: 'Half damage' },
      }).success,
    ).toBe(false)

    const empty = createMonsterInputSchema.safeParse({
      ...MONSTER_TEST_INPUT,
      actions: [{ id: 'blank', kind: 'special', name: 'Blank', description: '<p><br></p>' }],
    })
    expect(issueMessages(empty)).toContain(SPECIAL_ACTION_RULES_TEXT_MESSAGE)

    expect(
      issueMessages(
        monsterBodySchema.safeParse({
          ...MONSTER_TEST_INPUT,
          actions: [{ id: 'blank', kind: 'special', name: 'Blank' }],
        }),
      ),
    ).toContain(SPECIAL_ACTION_RULES_TEXT_MESSAGE)
  })

  it('rejects prose savingThrow on draft special rows', () => {
    expect(
      monsterActionDraftSchema.safeParse({
        id: 'glare',
        kind: 'special',
        savingThrow: { method: { kind: 'saving-throw', ability: 'wis' } },
      }).success,
    ).toBe(false)
  })

  it('reuses the shared spellcasting message for a dangling entry on save actions', () => {
    const result = createMonsterInputSchema.safeParse({
      ...MONSTER_TEST_INPUT,
      actions: [
        {
          id: 'cast',
          kind: 'spell',
          profile: 'primary',
          name: 'Spellcasting',
          castingAbility: { kind: 'ability', ability: 'int' },
          spells: [{ spellId: MONSTER_FIXTURE_SPELLS.fireball.id }],
        },
        {
          id: 'glare',
          kind: 'save',
          name: 'Fell Glare',
          resolution: {
            selectionMode: 'targets',
            target: { count: 1, kind: 'creature', proximity: { kind: 'reach' } },
            method: {
              kind: 'saving-throw',
              ability: 'wis',
              dcSource: {
                kind: 'ability',
                reference: { kind: 'shared', entryId: 'missing' },
                proficient: true,
              },
            },
            effects: [
              {
                id: 'fear',
                kind: 'damage',
                roll: { dice: { count: 1, faces: 6 } },
                damageType: 'psychic',
              },
            ],
            outcomes: [
              {
                result: 'failed-save',
                effects: [{ kind: 'effect-reference', effectId: 'fear', amount: 'full' }],
              },
              {
                result: 'successful-save',
                effects: [{ kind: 'effect-reference', effectId: 'fear', amount: 'none' }],
              },
            ],
          },
        },
      ],
    })
    expect(issueMessages(result)).toContain(
      'Shared spellcasting must use another spell entry that has its own ability.',
    )
  })
})
