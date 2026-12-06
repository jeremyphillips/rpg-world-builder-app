import { describe, expect, it } from 'vitest'

import type { ContentTrait } from '../../../../content/creature/traits/assignment/schema'
import { resolveCreatureTraitGrants } from '../traits'

const magicResistance: ContentTrait = {
  kind: 'template',
  id: 'magic-resistance',
  templateId: 'magic-resistance',
}

const packTactics: ContentTrait = {
  kind: 'template',
  id: 'pack-tactics',
  templateId: 'pack-tactics',
}

describe('resolveCreatureTraitGrants', () => {
  it('expands template, custom, and grant rows and drops unavailable rows', () => {
    const resolved = resolveCreatureTraitGrants([
      { trait: magicResistance, source: 'magic' },
      { trait: { ...packTactics, available: false }, source: 'hidden' },
      {
        trait: {
          kind: 'grant',
          id: 'darkvision',
          grantGroups: [
            { grants: [{ id: 'sense-1', kind: 'sense', type: 'darkvision', range: 60 }] },
          ],
        },
        source: 'sense',
      },
      {
        trait: {
          kind: 'custom',
          id: 'fey-ancestry',
          name: 'Fey Ancestry',
          grantGroups: [
            {
              grants: [
                {
                  id: 'charm-advantage',
                  kind: 'rollAdjustment',
                  mode: 'advantage',
                  rolls: [{ kind: 'saving-throw' }],
                  circumstance: { kind: 'vs-condition', conditionId: 'charmed' },
                },
              ],
            },
          ],
        },
        source: 'fey',
        parentLevel: 1,
      },
    ])

    expect(resolved.map((row) => row.grant.kind)).toEqual([
      'rollAdjustment',
      'sense',
      'rollAdjustment',
    ])
    expect(resolved[0]).toMatchObject({
      templateId: 'magic-resistance',
      sources: ['magic'],
      grant: {
        id: 'magic-resistance-effect',
        mode: 'advantage',
        circumstance: { kind: 'vs-magic' },
      },
    })
    expect(resolved[2]?.grant).toMatchObject({ id: 'charm-advantage', kind: 'rollAdjustment' })
  })

  it('keeps separate occurrences per assignment without merging sources', () => {
    const resolved = resolveCreatureTraitGrants([
      { trait: magicResistance, source: { id: 'species' }, parentLevel: 1 },
      {
        trait: { ...magicResistance, id: 'magic-resistance-2' },
        source: { id: 'feat' },
        parentLevel: 5,
      },
    ])

    expect(resolved).toHaveLength(2)
    expect(resolved.map((row) => row.sources[0])).toEqual([{ id: 'species' }, { id: 'feat' }])
    expect(resolved.map((row) => row.unlockLevel)).toEqual([1, 5])
    expect(resolved.every((row) => row.grant.id === 'magic-resistance-effect')).toBe(true)
    expect(resolved[0]?.occurrenceKey).not.toBe(resolved[1]?.occurrenceKey)
  })

  it('retains distinct template configs as separate occurrences', () => {
    const resolved = resolveCreatureTraitGrants([
      {
        trait: {
          kind: 'template',
          id: 'lr-3',
          templateId: 'legendary-resistance',
          config: { uses: { normal: 3 } },
        },
        source: 'first',
      },
      {
        trait: {
          kind: 'template',
          id: 'lr-4',
          templateId: 'legendary-resistance',
          config: { uses: { normal: 4 } },
        },
        source: 'second',
      },
    ])

    expect(resolved).toHaveLength(2)
    expect(resolved.map((row) => row.sources[0])).toEqual(['first', 'second'])
    expect(resolved[0]?.grant).toMatchObject({
      kind: 'saveOutcomeOverride',
      limitedUse: { count: { kind: 'fixed', value: 3 } },
    })
    expect(resolved[1]?.grant).toMatchObject({
      kind: 'saveOutcomeOverride',
      limitedUse: { count: { kind: 'fixed', value: 4 } },
    })
  })
})
