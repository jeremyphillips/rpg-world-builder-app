import { getClassBySlug } from '@rpg/catalog/classes'
import { getMonsterBySlug } from '@rpg/catalog/monsters'
import {
  contentGrantSchema,
  createSpeciesInputSchema,
  createSubclassInputSchema,
  grantGroupsSchema,
  resolveGrantRulesProse,
  type GrantGroups,
  type StatBlockProseDocument,
} from '@rpg/contracts'
import { describe, expect, it } from 'vitest'

import { resolvePersistedCustomClassFeatureFacing } from '../../../facing/domains/class-feature/resolvers/custom-class-feature-facing'
import {
  featureFromFormRow,
  featureToFormRow,
  subclassFeatureFromFormRow,
} from '../../../classes/lib/class-feature-form-fields'
import {
  getCatalogDrowHeritageGrantGroups,
  getCatalogDrowHeritageOption,
} from '../../fixtures/grant-display-fixtures'
import {
  heritageFromFormRow,
  heritageOptionToFormRow,
} from '../../../species/lib/species-heritage-form-values'
import { traitFromFormRow, traitToFormRow } from '../../../species/lib/species-trait-form-values'
import {
  buildMonsterInput,
  monsterToFormValues,
} from '../../../monsters/lib/form/monster-form-values'

function prosePlainText(document: StatBlockProseDocument): string {
  return document
    .flat()
    .map((part) => (part.kind === 'text' ? part.value : part.label))
    .join(' ')
}

function assertGrantIdsStable(before: GrantGroups, after: GrantGroups) {
  expect(after).toEqual(before)
  for (const group of after) {
    for (const grant of group.grants) {
      expect(grant.id.length).toBeGreaterThan(0)
    }
  }
}

type HostMatrixCase = {
  host: string
  grantGroups: GrantGroups
  roundTrip: () => GrantGroups
  facingSnippet: RegExp
  assertPublishShape: () => void
}

describe('grant per-host persistence matrix', () => {
  const rogueCant = (() => {
    const rogue = getClassBySlug('srd-cc-5.2.1', 'rogue')
    const feature = rogue.features.find((row) => row.name === "Thieves' Cant")
    if (feature?.kind !== 'custom' || !feature.grantGroups) {
      throw new Error('Expected seeded Rogue language grants')
    }
    return { feature, grantGroups: grantGroupsSchema.parse(feature.grantGroups) }
  })()

  const drowHeritage = (() => {
    const option = getCatalogDrowHeritageOption()
    const grantGroups = grantGroupsSchema.parse(getCatalogDrowHeritageGrantGroups())
    if (grantGroups.length === 0) throw new Error('Expected Drow heritage grant groups')
    return { option, grantGroups }
  })()

  const speciesTraitGrants = grantGroupsSchema.parse([
    {
      grants: [
        { id: 'sense-one', kind: 'sense', type: 'darkvision', range: 60 },
        {
          id: 'skill-one',
          kind: 'skillProficiency',
          grant: { kind: 'fixed', skillIds: ['perception'] },
        },
      ],
    },
  ])

  const monsterGrantGroups = grantGroupsSchema.parse([
    {
      grants: [{ id: 'common-language', kind: 'languages', languageIds: ['common'] }],
    },
  ])

  const cases: HostMatrixCase[] = [
    {
      host: 'classFeature',
      grantGroups: rogueCant.grantGroups,
      roundTrip: () => {
        const row = featureToFormRow(rogueCant.feature)
        const saved = featureFromFormRow({ ...row, id: row.id! })
        expect(saved.kind).toBe('custom')
        if (saved.kind !== 'custom') throw new Error('expected custom feature')
        return grantGroupsSchema.parse(saved.grantGroups ?? [])
      },
      facingSnippet: /Common|language/i,
      assertPublishShape: () => {
        const feature = featureFromFormRow({
          ...featureToFormRow(rogueCant.feature),
          id: rogueCant.feature.id,
        })
        expect(feature).toMatchObject({ kind: 'custom', grantGroups: rogueCant.grantGroups })
      },
    },
    {
      host: 'subclassFeature',
      grantGroups: grantGroupsSchema.parse([
        {
          unlock: { level: 3 },
          grants: [
            {
              kind: 'languageChoice',
              id: 'subclass-language',
              choose: 1,
              categories: ['standard'],
            },
          ],
        },
      ]),
      roundTrip: () => {
        const saved = subclassFeatureFromFormRow({
          kind: 'custom',
          id: 'subclass-feature',
          name: 'Example feature',
          level: '3',
          grantGroups: grantGroupsSchema.parse([
            {
              unlock: { level: 3 },
              grants: [
                {
                  kind: 'languageChoice',
                  id: 'subclass-language',
                  choose: 1,
                  categories: ['standard'],
                },
              ],
            },
          ]),
        })
        if (saved.kind !== 'custom') throw new Error('expected custom subclass feature')
        return grantGroupsSchema.parse(saved.grantGroups ?? [])
      },
      facingSnippet: /language/i,
      assertPublishShape: () => {
        const saved = subclassFeatureFromFormRow({
          kind: 'custom',
          id: 'feat',
          name: 'Feat',
          level: '3',
          grantGroups: grantGroupsSchema.parse([
            {
              unlock: { level: 3 },
              grants: [
                {
                  kind: 'languageChoice',
                  id: 'subclass-language',
                  choose: 1,
                  categories: ['standard'],
                },
              ],
            },
          ]),
        })
        if (saved.kind !== 'custom') throw new Error('expected custom subclass feature')
        expect(
          createSubclassInputSchema.safeParse({
            slug: 'matrix-subclass',
            name: 'Matrix',
            classId: 'srd-cc-5.2.1:fighter',
            features: [saved],
          }).success,
        ).toBe(true)
      },
    },
    {
      host: 'speciesTrait',
      grantGroups: speciesTraitGrants,
      roundTrip: () => {
        const row = traitToFormRow({
          id: 'keen',
          kind: 'custom',
          name: 'Keen Senses',
          grantGroups: speciesTraitGrants,
        })
        const saved = traitFromFormRow({ ...row, id: row.id!, available: true })
        if (saved.kind !== 'custom') throw new Error('expected custom species trait')
        return grantGroupsSchema.parse(saved.grantGroups ?? [])
      },
      facingSnippet: /Darkvision|Perception/i,
      assertPublishShape: () => {
        const trait = traitFromFormRow({
          ...traitToFormRow({
            id: 'keen',
            kind: 'custom',
            name: 'Keen Senses',
            grantGroups: speciesTraitGrants,
          }),
          id: 'keen',
          available: true,
        })
        expect(
          createSpeciesInputSchema.safeParse({
            slug: 'matrix-folk',
            name: 'Matrix Folk',
            creatureType: 'humanoid',
            sizes: ['medium'],
            movement: { walk: 30 },
            traits: [trait],
          }).success,
        ).toBe(true)
      },
    },
    {
      host: 'speciesHeritage',
      grantGroups: drowHeritage.grantGroups,
      roundTrip: () => {
        const option = drowHeritage.option
        if (option.kind !== 'custom') throw new Error('Expected custom Drow heritage option')
        const row = heritageOptionToFormRow(option)
        const saved = heritageFromFormRow(
          {
            id: 'heritage',
            name: 'Lineage',
            description: '',
            choose: 1,
            options: [{ ...row, name: `${row.name} ` }],
          },
          { id: 'heritage', name: 'Lineage', choose: 1, options: [option] },
        )
        const next = saved.options.find((entry) => entry.id === option.id)
        if (!next || next.kind !== 'custom') {
          throw new Error('Expected custom heritage option grants')
        }
        return grantGroupsSchema.parse(next.grantGroups ?? [])
      },
      facingSnippet: /Darkvision|spell|Dancing/i,
      assertPublishShape: () => {
        expect(drowHeritage.option.kind).toBe('custom')
        expect(grantGroupsSchema.safeParse(drowHeritage.grantGroups).success).toBe(true)
      },
    },
    {
      host: 'monsterCustomTrait',
      grantGroups: monsterGrantGroups,
      roundTrip: () => {
        const seed = getMonsterBySlug('srd-cc-5.2.1', 'kobold-warrior')
        const values = monsterToFormValues(seed)
        values.traits = [
          {
            id: 'custom-trait',
            kind: 'custom',
            name: 'Common speech',
            description: '<p>Speaks Common.</p>',
            grantGroups: monsterGrantGroups,
          },
        ]
        const input = buildMonsterInput(values, { entity: seed }, 'draft')
        const trait = input.traits?.[0] as { kind?: string; grantGroups?: GrantGroups } | undefined
        if (!trait || trait.kind !== 'custom') throw new Error('Expected custom monster trait')
        return grantGroupsSchema.parse(trait.grantGroups ?? [])
      },
      facingSnippet: /Common/i,
      assertPublishShape: () => {
        const seed = getMonsterBySlug('srd-cc-5.2.1', 'kobold-warrior')
        const values = monsterToFormValues(seed)
        values.traits = [
          {
            id: 'custom-trait',
            kind: 'custom',
            name: 'Common speech',
            description: '<p>Speaks Common.</p>',
            grantGroups: monsterGrantGroups,
          },
        ]
        const trait = buildMonsterInput(values, { entity: seed }, 'draft').traits?.[0] as
          | { kind?: string; grantGroups?: GrantGroups }
          | undefined
        expect(trait).toMatchObject({ kind: 'custom', grantGroups: monsterGrantGroups })
      },
    },
  ]

  it.each(cases)(
    '$host preserves grant groups through serialization',
    ({ grantGroups, roundTrip }) => {
      const after = roundTrip()
      assertGrantIdsStable(grantGroups, after)
    },
  )

  it.each(cases)(
    '$host emits structured grant facing prose',
    ({ grantGroups, facingSnippet, host }) => {
      const text = prosePlainText(resolveGrantRulesProse(grantGroups).prose)
      expect(text).toMatch(facingSnippet)

      if (host === 'classFeature') {
        const facing = resolvePersistedCustomClassFeatureFacing({
          ...rogueCant.feature,
          kind: 'custom',
        })
        expect(facing.status).toBe('ready')
      }
    },
  )

  it.each(cases)('$host keeps publish-shaped grant payloads', ({ assertPublishShape }) => {
    assertPublishShape()
  })

  it('exposes grant prose through the public runtime alias', async () => {
    const runtime = await import('@rpg/contracts/runtime')
    const root = await import('@rpg/contracts')
    expect(runtime.resolveGrantRulesProse).toBe(root.resolveGrantRulesProse)
    expect(prosePlainText(runtime.resolveGrantRulesProse(rogueCant.grantGroups).prose)).toMatch(
      /Common|Cant/i,
    )
  })

  it('validates every matrix grant against the atomic union', () => {
    for (const { grantGroups } of cases) {
      for (const group of grantGroups) {
        for (const grant of group.grants) {
          expect(contentGrantSchema.safeParse(grant).success).toBe(true)
        }
      }
    }
  })
})
