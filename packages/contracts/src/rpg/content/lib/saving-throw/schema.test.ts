import { describe, expect, it } from 'vitest'

import '../../mechanical-definition-registrations'
import { contentTraitSchema } from '../../species'
import {
  createMonsterInputSchema,
  monsterActionDraftSchema,
  monsterActionSchema,
} from '../../monster'
import { MONSTER_TEST_INPUT } from '../../monster/test-fixtures'
import { SPECIAL_ACTION_RULES_TEXT_MESSAGE } from '../../monster/action/save-refinements'
import { HERITAGE_SAVE_TRAIT_REJECTED_MESSAGE } from '../grants/save-content-trait-refinements'
import { createSpeciesInputSchema } from '../../species'

const save = {
  method: {
    kind: 'saving-throw' as const,
    ability: 'wis' as const,
    dcSource: { kind: 'fixed' as const, dc: 15 },
  },
  targets: 'each creature in a 30-foot emanation',
  failure: 'The creature is frightened.',
}

function issueMessages(result: { success: boolean; error?: { issues: { message: string }[] } }) {
  if (result.success) return []
  return result.error?.issues.map((issue) => issue.message) ?? []
}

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
        createMonsterInputSchema.safeParse({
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
})

describe('contentTraitSchema save kind', () => {
  it('parses species body save traits and rejects heritage save options', () => {
    const resolution = {
      selectionMode: 'targets' as const,
      target: { count: 1, kind: 'creature' as const, proximity: { kind: 'reach' as const } },
      method: {
        kind: 'saving-throw' as const,
        ability: 'con' as const,
        dcSource: { kind: 'fixed' as const, dc: 13 },
      },
      effects: [
        {
          id: 'd1',
          kind: 'damage' as const,
          roll: { dice: { count: 2, faces: 6 } },
          damageType: 'fire' as const,
        },
      ],
      outcomes: [
        {
          result: 'failed-save' as const,
          effects: [{ kind: 'effect-reference' as const, effectId: 'd1', amount: 'full' as const }],
        },
        {
          result: 'successful-save' as const,
          effects: [{ kind: 'effect-reference' as const, effectId: 'd1', amount: 'half' as const }],
        },
      ],
    }

    expect(
      contentTraitSchema.safeParse({
        kind: 'save',
        id: 'burst',
        name: 'Heat Pulse',
        resolution,
      }).success,
    ).toBe(true)

    const speciesWithHeritageSave = createSpeciesInputSchema.safeParse({
      slug: 'test-folk',
      name: 'Test Folk',
      creatureType: 'humanoid',
      sizes: ['medium'],
      movement: { walk: 30 },
      traits: [],
      heritage: {
        id: 'lineage',
        name: 'Lineage',
        choose: 1,
        options: [{ kind: 'save', id: 'bad', name: 'Nope', resolution }],
      },
    })
    expect(speciesWithHeritageSave.success).toBe(false)
    expect(issueMessages(speciesWithHeritageSave)).toContain(HERITAGE_SAVE_TRAIT_REJECTED_MESSAGE)
  })
})
