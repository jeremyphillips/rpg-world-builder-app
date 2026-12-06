import { describe, expect, it } from 'vitest'

import { createMonsterInputSchema } from '../../../../index'
import {
  CONE_AREA,
  FIRE_DAMAGE,
  MONSTER_TEST_INPUT,
  issueMessages,
  monsterSaveAction,
  monsterSaveResolutionMethod,
} from '../../../__tests__/fixtures/test-fixtures'

describe('monster save refinements', () => {
  it('accepts a multi-damage save', () => {
    const cold = { ...FIRE_DAMAGE, id: 'cold', damageType: 'cold' }
    const parsed = createMonsterInputSchema.safeParse({
      ...MONSTER_TEST_INPUT,
      actions: [
        monsterSaveAction({
          selectionMode: 'self',
          areaOfEffect: CONE_AREA,
          method: monsterSaveResolutionMethod('dex'),
          effects: [FIRE_DAMAGE, cold],
          outcomes: [
            {
              result: 'failed-save',
              effects: [
                { kind: 'effect-reference', effectId: 'damage', amount: 'full' },
                { kind: 'effect-reference', effectId: 'cold', amount: 'full' },
              ],
            },
            {
              result: 'successful-save',
              effects: [
                { kind: 'effect-reference', effectId: 'damage', amount: 'half' },
                { kind: 'effect-reference', effectId: 'cold', amount: 'half' },
              ],
            },
          ],
        }),
        {
          id: 'extra',
          kind: 'custom' as const,
          name: 'Extra',
          description: 'Optional rules text.',
          recognizedPresetId: 'not-in-the-registry',
        },
      ],
    })
    expect(parsed.success).toBe(true)
  })

  it('rejects unsupported save shapes', () => {
    const cases = [
      monsterSaveAction({
        selectionMode: 'point',
        origin: { proximity: { kind: 'distance', distance: { value: 30, unit: 'ft' } } },
        areaOfEffect: CONE_AREA,
        method: monsterSaveResolutionMethod('dex'),
        effects: [FIRE_DAMAGE],
        outcomes: [
          {
            result: 'failed-save',
            effects: [{ kind: 'effect-reference', effectId: 'damage', amount: 'full' }],
          },
        ],
      }),
      monsterSaveAction({
        selectionMode: 'none',
        method: monsterSaveResolutionMethod('dex'),
        effects: [FIRE_DAMAGE],
        outcomes: [
          {
            result: 'failed-save',
            effects: [{ kind: 'effect-reference', effectId: 'damage', amount: 'full' }],
          },
        ],
      }),
      monsterSaveAction({
        selectionMode: 'self',
        areaOfEffect: CONE_AREA,
        method: monsterSaveResolutionMethod('dex'),
        effects: [{ id: 'healing', kind: 'healing', roll: { dice: { count: 1, faces: 8 } } }],
        outcomes: [
          {
            result: 'failed-save',
            effects: [{ kind: 'effect-reference', effectId: 'healing', amount: 'full' }],
          },
        ],
      }),
      monsterSaveAction({
        selectionMode: 'self',
        areaOfEffect: CONE_AREA,
        method: monsterSaveResolutionMethod('dex'),
        effects: [
          {
            id: 'temporary-hit-points',
            kind: 'temporary-hit-points',
            roll: { dice: { count: 1, faces: 4 } },
          },
        ],
        outcomes: [
          {
            result: 'failed-save',
            effects: [
              { kind: 'effect-reference', effectId: 'temporary-hit-points', amount: 'full' },
            ],
          },
        ],
      }),
      monsterSaveAction({
        selectionMode: 'self',
        areaOfEffect: CONE_AREA,
        method: { kind: 'automatic' },
        effects: [FIRE_DAMAGE],
        outcomes: [
          {
            result: 'applied',
            effects: [{ kind: 'effect-reference', effectId: 'damage', amount: 'full' }],
          },
        ],
      }),
    ]
    const messages = [
      'Saving throw actions select an area from self or creatures in reach or at a distance.',
      'Saving throw actions select an area from self or creatures in reach or at a distance.',
      'Saving throw actions can only deal damage.',
      'Saving throw actions can only deal damage.',
    ]
    cases.forEach((action, index) => {
      const parsed = createMonsterInputSchema.safeParse({
        ...MONSTER_TEST_INPUT,
        actions: [action],
      })
      if (index < messages.length) {
        expect(issueMessages(parsed)).toContain(messages[index])
      } else {
        expect(parsed.error?.issues).toEqual(
          expect.arrayContaining([
            expect.objectContaining({ path: ['actions', 0, 'resolution', 'method', 'kind'] }),
          ]),
        )
      }
    })
  })
})
