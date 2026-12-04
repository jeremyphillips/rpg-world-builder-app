import { describe, expect, it } from 'vitest'
import type { RefinementCtx, ZodIssue } from 'zod'

import '../../../../mechanical-definition-registrations'
import { buildBreathPresetResolution } from '../../../action/presets/save-breath-initialization'
import { monsterActionSchema } from '../../index'
import { refineSaveHostConstraints } from '../../../../lib/resolution/envelope-save/save-host-constraints'

function collectRefinementIssues(run: (ctx: RefinementCtx) => void): ZodIssue[] {
  const issues: ZodIssue[] = []
  run({
    addIssue(issue: ZodIssue) {
      issues.push(issue)
    },
  } as unknown as RefinementCtx)
  return issues
}

const target = {
  count: 1,
  kind: 'creature' as const,
  proximity: { kind: 'reach' as const },
}

function parseSave(resolution: Record<string, unknown>) {
  return monsterActionSchema.safeParse({
    id: 'save',
    kind: 'save',
    name: 'Breath',
    resolution: {
      selectionMode: 'targets',
      target,
      ...resolution,
      method: {
        kind: 'saving-throw',
        ability: 'dex',
        dcSource: {
          kind: 'ability',
          reference: { kind: 'ability', ability: 'con' },
          proficient: true,
        },
      },
    },
  })
}

describe('monster save fixed-area family', () => {
  it('rejects breath-weapon saves that keep a creature target', () => {
    const resolution = buildBreathPresetResolution('fire-breath')
    const issues = collectRefinementIssues((ctx) =>
      refineSaveHostConstraints(
        {
          namespace: 'monster-action',
          definitionId: 'save',
          familyId: 'breath-weapon',
          resolution: { ...resolution, target },
        },
        ctx,
        ['resolution'],
      ),
    )
    expect(issues.map((issue) => issue.message)).toContain(
      'Area-from-self saves cannot select a creature target.',
    )
  })

  it('accepts breath-weapon saves with self selection and an area', () => {
    const resolution = buildBreathPresetResolution('fire-breath')
    const result = monsterActionSchema.safeParse({
      id: 'breath',
      kind: 'save',
      name: 'Breath',
      familyId: 'breath-weapon',
      resolution,
    })
    expect(result.success).toBe(true)
  })
})

describe('monster save damage linkage', () => {
  it('accepts a failed full reference paired with success none', () => {
    const result = parseSave({
      effects: [
        { id: 'fire', kind: 'damage', roll: { dice: { count: 1, faces: 6 } }, damageType: 'fire' },
      ],
      outcomes: [
        {
          result: 'failed-save',
          effects: [{ kind: 'effect-reference', effectId: 'fire', amount: 'full' }],
        },
        {
          result: 'successful-save',
          effects: [{ kind: 'effect-reference', effectId: 'fire', amount: 'none' }],
        },
      ],
    })
    expect(result.success).toBe(true)
  })

  it('rejects an orphan definition, a half failed amount, and an unmatched success reference', () => {
    const result = parseSave({
      effects: [
        {
          id: 'orphan',
          kind: 'damage',
          roll: { dice: { count: 1, faces: 6 } },
          damageType: 'fire',
        },
        { id: 'used', kind: 'damage', roll: { dice: { count: 1, faces: 6 } }, damageType: 'cold' },
      ],
      outcomes: [
        {
          result: 'failed-save',
          effects: [{ kind: 'effect-reference', effectId: 'used', amount: 'half' }],
        },
        {
          result: 'successful-save',
          effects: [{ kind: 'effect-reference', effectId: 'orphan', amount: 'full' }],
        },
      ],
    })
    expect(result.success).toBe(false)
    if (result.success) return
    const messages = result.error.issues.map((issue) => issue.message)
    expect(messages).toContain('Each damage definition is referenced by the failed save.')
    expect(messages).toContain('Failed save damage is the full amount.')
    expect(messages).toContain('Successful save damage must match a failed-save damage definition.')
  })
})
