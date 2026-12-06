import { describe, expect, it } from 'vitest'

import { normalizeSaveResolutionDraft } from '../normalize-save-resolution'

describe('normalizeSaveResolutionDraft', () => {
  it('forces Death Burst to self without changing an ordinary creature Save', () => {
    const target = { kind: 'creature' }
    const draft = {
      selectionMode: 'targets',
      target,
      areaOfEffect: { shape: 'emanation' },
      occupantRequirements: [{ kind: 'willing' }],
    }
    expect(
      normalizeSaveResolutionDraft(
        draft,
        {
          namespace: 'creature-trait',
          definitionId: 'death-burst',
          familyId: 'death-burst',
        },
        { completeGeometry: true },
      ),
    ).toEqual({
      selectionMode: 'self',
      areaOfEffect: draft.areaOfEffect,
      occupantRequirements: draft.occupantRequirements,
    })
    expect(
      normalizeSaveResolutionDraft(draft, {
        namespace: 'creature-trait',
        definitionId: 'save',
      }),
    ).toEqual({ selectionMode: 'targets', target })
    expect(draft.target).toBe(target)
  })

  it('leaves a foreign family untouched and retains the active branch after detaching', () => {
    const draft = { selectionMode: 'self', areaOfEffect: { shape: 'cone' } }
    expect(
      normalizeSaveResolutionDraft(draft, {
        namespace: 'creature-trait',
        definitionId: 'save',
        familyId: 'breath-weapon',
      }),
    ).toBe(draft)
    expect(
      normalizeSaveResolutionDraft(draft, {
        namespace: 'monster-action',
        definitionId: 'save',
      }),
    ).toEqual(draft)
  })
  it('clears the inactive DC branch without completing the Save method', () => {
    const method = {
      kind: 'saving-throw',
      dcSource: {
        kind: 'fixed',
        dc: 12,
        reference: { kind: 'shared', entryId: 'old-source' },
        proficient: true,
      },
    }
    expect(
      normalizeSaveResolutionDraft(
        { method },
        {
          namespace: 'creature-trait',
          definitionId: 'save',
        },
        { normalizeMethod: true },
      ),
    ).toEqual({
      method: { kind: 'saving-throw', dcSource: { kind: 'fixed', dc: 12 } },
    })
  })
  it('orders Save outcomes and retains repeat-linked and dangling references after unlinking damage', () => {
    const repeat = { kind: 'effect-reference', effectId: 'repeat-damage', amount: 'full' }
    const dangling = { kind: 'effect-reference', effectId: 'missing', amount: 'half' }
    const draft = {
      selectionMode: 'targets',
      effects: [
        { id: 'unlinked', kind: 'damage' },
        { id: 'repeat-damage', kind: 'damage' },
      ],
      outcomes: [
        { result: 'successful-save', effects: [dangling] },
        {
          result: 'failed-save',
          effects: [],
          repeatSave: {
            timing: { participant: 'target', boundary: 'end', which: 'next' },
            secondFailure: { effects: [repeat] },
          },
        },
      ],
    }
    const normalized = normalizeSaveResolutionDraft(
      draft,
      { namespace: 'monster-action', definitionId: 'save' },
      { normalizeOutcomes: true },
    )
    expect(normalized.effects).toEqual([draft.effects[1]])
    expect(normalized.outcomes).toEqual([draft.outcomes[1], draft.outcomes[0]])
    expect(draft.effects).toHaveLength(2)
  })
})
