import { afterEach, describe, expect, it, vi } from 'vitest'

import { planLinkedEffectAdd, planLinkedEffectRemove } from '../linked-effect-plan'
import { nextResolutionEffectId } from '../resolution-effect-id-alloc'
import { resolutionEffectIdSchema } from '../resolution-effect-id'

describe('nextResolutionEffectId', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('allocates an opaque id that is not a kind alias', () => {
    const uuid = vi.spyOn(crypto, 'randomUUID')
    const colliding = '00000000-0000-4000-8000-000000000001'
    const opaque = '00000000-0000-4000-8000-000000000002'
    uuid.mockReturnValueOnce(colliding).mockReturnValueOnce(opaque)
    const id = nextResolutionEffectId(['damage', colliding])
    expect(id).toBe(opaque)
  })
})

describe('planLinkedEffectAdd', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('creates one definition with a full owner reference and a none success reference', () => {
    const effectOpaque = '00000000-0000-4000-8000-0000000000aa'
    vi.spyOn(crypto, 'randomUUID').mockReturnValue(effectOpaque)
    const plan = planLinkedEffectAdd({
      existingIds: [],
      definition: { kind: 'damage' as const, damageType: 'fire' },
      owner: { result: 'failed-save', amount: 'full' },
      linked: [{ result: 'successful-save', amount: 'none' }],
    })
    expect(plan.effectId).toBe(effectOpaque)
    expect(plan.definition).toEqual({
      id: effectOpaque,
      kind: 'damage',
      damageType: 'fire',
    })
    expect(plan.references).toEqual([
      {
        result: 'failed-save',
        reference: { kind: 'effect-reference', effectId: effectOpaque, amount: 'full' },
      },
      {
        result: 'successful-save',
        reference: { kind: 'effect-reference', effectId: effectOpaque, amount: 'none' },
      },
    ])
  })
})

describe('planLinkedEffectRemove', () => {
  it('removes the definition and every outcome reference while preserving unrelated rows', () => {
    const keep = resolutionEffectIdSchema.parse('keep')
    const drop = resolutionEffectIdSchema.parse('drop')
    const plan = planLinkedEffectRemove({
      library: [
        { id: drop, kind: 'damage' },
        { id: keep, kind: 'damage' },
      ],
      outcomes: [
        {
          result: 'failed-save',
          effects: [
            { kind: 'effect-reference', effectId: drop, amount: 'full' },
            { kind: 'effect-reference', effectId: keep, amount: 'full' },
          ],
          repeatSave: {
            timing: { participant: 'target', boundary: 'end', which: 'next' },
            successOnRepeatEndsEffect: true,
            secondFailure: {
              effects: [{ kind: 'effect-reference', effectId: drop, amount: 'full' }],
            },
          },
        },
        {
          result: 'successful-save',
          effects: [
            { kind: 'effect-reference', effectId: drop, amount: 'none' },
            { kind: 'effect-reference', effectId: keep, amount: 'half' },
          ],
        },
      ],
      effectId: drop,
    })
    expect(plan.library).toEqual([{ id: keep, kind: 'damage' }])
    expect(plan.outcomes[0]?.effects).toEqual([
      { kind: 'effect-reference', effectId: keep, amount: 'full' },
    ])
    expect(plan.outcomes[0]?.repeatSave?.secondFailure.effects).toEqual([])
    expect(plan.outcomes[1]?.effects).toEqual([
      { kind: 'effect-reference', effectId: keep, amount: 'half' },
    ])
  })
})
