import { EFFECT_END_TIMING_OPTION_IDS, type AttackOnHitDraft } from '@rpg/contracts'
import { describe, expect, it } from 'vitest'

import { hydratePropertyOnHitFormValues } from '../../../../equipment/lib/instance-editor/equipment-property-on-hit-draft.lib'
import { hydrateOnHitInAction } from './hydrate-effect-end-authoring'
import {
  applyNormalizedAttackOnHitDraft,
  effectRowHasInput,
  normalizeAttackOnHitDraft,
} from './normalize-attack-on-hit'

const sharedOnHitEffects = [
  {
    kind: 'damage',
    damageType: 'fire',
    roll: { dice: { count: 1, faces: 6 } },
    description: ' while burning ',
  },
  {
    kind: 'condition',
    conditionId: 'prone',
    effectEndOption: EFFECT_END_TIMING_OPTION_IDS.sourceStartNext,
    damageType: 'fire',
    roll: { dice: { count: 2, faces: 6 } },
  },
  { kind: 'note', description: '   ' },
  {},
  {
    kind: 'condition',
    conditionId: 'petrified',
    replacesConditionId: 'restrained',
  },
] as const

function finalizeOnHitHost(host: Record<string, unknown>): Record<string, unknown> | undefined {
  applyNormalizedAttackOnHitDraft(host)
  return host.onHit as Record<string, unknown> | undefined
}

describe('normalizeAttackOnHitDraft', () => {
  it('drops an untouched on-hit shell and keeps started incomplete rows', () => {
    expect(normalizeAttackOnHitDraft({ effects: [] })).toBeUndefined()
    expect(normalizeAttackOnHitDraft({ effects: [{}] })).toBeUndefined()
    expect(normalizeAttackOnHitDraft({ effects: [{ kind: 'condition' }] })).toEqual({
      effects: [{ kind: 'condition' }],
    })
    expect(
      normalizeAttackOnHitDraft({
        effects: [{ kind: 'damage', damageType: 'fire', roll: { dice: { count: 1 } } }],
      }),
    ).toEqual({
      effects: [{ kind: 'damage', damageType: 'fire', roll: { dice: { count: 1 } } }],
    })
  })

  it('strips cross-kind fields and blank note copy', () => {
    expect(
      normalizeAttackOnHitDraft({
        effects: [
          {
            kind: 'condition',
            conditionId: 'paralyzed',
            damageType: 'fire',
            roll: { dice: { count: 1, faces: 6 } },
          },
          { kind: 'note', description: '   ' },
        ],
      }),
    ).toEqual({
      effects: [
        { kind: 'condition', conditionId: 'paralyzed' },
        { kind: 'note', description: '   ' },
      ],
    })
  })

  it('identifies row input for kind, roll, and ephemeral condition timing', () => {
    expect(effectRowHasInput({})).toBe(false)
    expect(effectRowHasInput({ kind: 'note' })).toBe(true)
    expect(effectRowHasInput({ roll: { flat: 1 } })).toBe(true)
    expect(effectRowHasInput({ effectEndOption: EFFECT_END_TIMING_OPTION_IDS.timed })).toBe(true)
  })
})

describe('action onHit vs property onHit hydration and normalization', () => {
  it('matches hydrate + normalize results for the same authored effects', () => {
    const effects: Record<string, unknown>[] = sharedOnHitEffects.map((row) => ({ ...row }))
    const action = hydrateOnHitInAction({
      onHit: { effects } as AttackOnHitDraft,
    })
    const property = hydratePropertyOnHitFormValues(
      {
        equipmentId: 'sword',
        magical: true,
        magicProperties: [
          {
            kind: 'preset',
            propertyId: 'srd-cc-5.2.1:weapon-on-hit-effects',
            onHit: { effects: effects.map((row) => ({ ...row })) } as AttackOnHitDraft,
          },
        ],
      },
      'srd-cc-5.2.1:weapon-on-hit-effects',
    )

    expect(property.onHit).toEqual(action.onHit)

    const actionNormalized = finalizeOnHitHost(structuredClone(action))
    const propertyNormalized = finalizeOnHitHost(structuredClone(property))
    expect(propertyNormalized).toEqual(actionNormalized)
    const normalizedEffects = actionNormalized?.effects
    expect(Array.isArray(normalizedEffects) && normalizedEffects).toHaveLength(4)
    expect(
      Array.isArray(normalizedEffects) &&
        normalizedEffects.some(
          (row) =>
            typeof row === 'object' &&
            row !== null &&
            'kind' in row &&
            row.kind === 'condition' &&
            'conditionId' in row &&
            row.conditionId === 'prone' &&
            'end' in row,
        ),
    ).toBe(true)
  })
})
