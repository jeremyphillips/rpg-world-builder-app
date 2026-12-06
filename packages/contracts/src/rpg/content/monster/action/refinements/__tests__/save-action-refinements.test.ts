import { describe, expect, it } from 'vitest'

import '../../../../mechanical-definition-registrations'
import { createMonsterInputSchema } from '../../../../monster'
import {
  CONE_AREA,
  FIRE_DAMAGE,
  MONSTER_TEST_INPUT,
  issueMessages,
  monsterSaveAction,
  monsterSaveResolutionMethod,
} from '../../../__tests__/fixtures/test-fixtures'

describe('monster save refinements', () => {
  it('accepts a multi-damage save with an unrecognized recognizedPresetId string', () => {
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
    if (!parsed.success) return
    const actions = parsed.data.actions as Array<{ recognizedPresetId?: string }>
    expect(actions[1]).toMatchObject({ recognizedPresetId: 'not-in-the-registry' })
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
      'Invalid input: expected "saving-throw"',
    ]
    cases.forEach((action, index) => {
      const parsed = createMonsterInputSchema.safeParse({
        ...MONSTER_TEST_INPUT,
        actions: [action],
      })
      expect(issueMessages(parsed)).toContain(messages[index])
    })
  })
})
