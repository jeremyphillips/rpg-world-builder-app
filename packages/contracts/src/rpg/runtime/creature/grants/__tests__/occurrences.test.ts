import { describe, expect, it } from 'vitest'

import {
  expandGrantOccurrences,
  parseGrantOccurrenceKey,
  serializeGrantOccurrenceKey,
} from '../occurrences'
import { resolveCreatureTraitGrants } from '../traits'
import { resolveCreatureSenses } from '../senses'

const darkvisionTemplate = {
  kind: 'template' as const,
  id: 'dv-60',
  templateId: 'sense-darkvision',
  config: { range: 60 },
}

const darkvisionTemplate120 = {
  kind: 'template' as const,
  id: 'dv-120',
  templateId: 'sense-darkvision',
  config: { range: 120 },
}

describe('expandGrantOccurrences', () => {
  it.each([
    { order: 'first-second', firstId: 'dv-60', secondId: 'dv-120' },
    { order: 'second-first', firstId: 'dv-120', secondId: 'dv-60' },
  ])(
    'preserves distinct configs regardless of assignment order ($order)',
    ({ firstId, secondId }) => {
      const first = firstId === 'dv-60' ? darkvisionTemplate : darkvisionTemplate120
      const second = secondId === 'dv-60' ? darkvisionTemplate : darkvisionTemplate120

      const occurrences = expandGrantOccurrences([
        {
          trait: first,
          source: 'first',
          host: 'speciesTrait',
          ownerId: 'elf',
          assignmentId: first.id,
          parentLevel: 1,
        },
        {
          trait: second,
          source: 'second',
          host: 'speciesTrait',
          ownerId: 'elf',
          assignmentId: second.id,
          parentLevel: 1,
        },
      ])

      expect(occurrences).toHaveLength(2)
      expect(new Set(occurrences.map((row) => row.key)).size).toBe(2)
      expect(occurrences.map((row) => row.templateId)).toEqual([
        'sense-darkvision',
        'sense-darkvision',
      ])
      expect(occurrences.map((row) => row.grant)).toEqual([
        expect.objectContaining({ kind: 'sense', range: first.config.range }),
        expect.objectContaining({ kind: 'sense', range: second.config.range }),
      ])
    },
  )

  it('filters by character level without collapsing occurrences', () => {
    const occurrences = expandGrantOccurrences(
      [
        {
          trait: {
            kind: 'custom',
            id: 'feature',
            grantGroups: [
              {
                unlock: { level: 3 },
                grants: [{ id: 'lang-3', kind: 'languages', languageIds: ['elvish'] }],
              },
              {
                unlock: { level: 5 },
                grants: [{ id: 'lang-5', kind: 'languages', languageIds: ['dwarvish'] }],
              },
            ],
          },
          source: 'class',
          host: 'classFeature',
          ownerId: 'ranger',
          assignmentId: 'feature',
          parentLevel: 1,
          unlockAxis: 'owning-class',
        },
      ],
      { characterLevel: 3 },
    )

    expect(occurrences).toHaveLength(1)
    expect(occurrences[0]?.grant).toMatchObject({ kind: 'languages', languageIds: ['elvish'] })
  })

  it('round-trips occurrence keys and stores template definition separately', () => {
    const identity = {
      host: 'speciesTrait' as const,
      ownerId: 'elf',
      assignmentId: 'darkvision',
      grantRowId: 'sense-darkvision-effect',
    }
    const key = serializeGrantOccurrenceKey(identity)
    expect(parseGrantOccurrenceKey(key)).toEqual(identity)

    const [occurrence] = expandGrantOccurrences([
      {
        trait: darkvisionTemplate,
        source: 'elf',
        host: 'speciesTrait',
        ownerId: 'elf',
        assignmentId: 'darkvision',
      },
    ])
    expect(occurrence?.templateId).toBe('sense-darkvision')
    expect(parseGrantOccurrenceKey(occurrence!.key).grantRowId).toBe('sense-darkvision-effect')
  })
})

describe('scoped stat-block expansion', () => {
  it('aggregates senses via domain reducer while retaining both ranges in grants', () => {
    const grants = resolveCreatureTraitGrants([
      { trait: darkvisionTemplate, source: 'dv-60', parentLevel: 1 },
      { trait: darkvisionTemplate120, source: 'dv-120', parentLevel: 1 },
    ]).map((row) => row.grant)

    expect(resolveCreatureSenses({ grants })).toEqual([{ type: 'darkvision', range: 120 }])
    expect(grants.filter((grant) => grant.kind === 'sense')).toHaveLength(2)
  })
})
