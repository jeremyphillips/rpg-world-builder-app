import { describe, expect, it } from 'vitest'

import { inspectCatalogGrantUsage } from '../catalog-grant-usage-inspection'

describe('inspectCatalogGrantUsage', () => {
  it('reports unavailable spell references without inventing choice options', () => {
    const inspection = inspectCatalogGrantUsage({
      species: [],
      classes: [
        {
          id: 'srd-cc-5.2.1:wizard',
          slug: 'wizard',
          rulesetId: 'srd-cc-5.2.1',
          catalogLayer: 'system',
          status: 'published',
          campaignId: null,
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
          name: 'Wizard',
          primaryAbilities: ['int'],
          hitDie: 6,
          proficiencies: {
            savingThrows: ['int', 'wis'],
            armor: { categories: [], items: [] },
            weapons: { categories: ['simple'], items: [] },
            skills: { categories: [], items: [] },
          },
          features: [
            {
              kind: 'custom',
              id: 'bad-spells',
              name: 'Bad Spells',
              level: 1,
              grantGroups: [
                {
                  grants: [
                    {
                      id: 'spell-grant',
                      kind: 'spells',
                      spellIds: ['missing-spell-id'],
                      ability: 'int',
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
      spells: new Set(['known-spell']),
      equipment: new Set(),
      characterLevel: 1,
    })

    expect(inspection.unavailableReferences).toEqual([
      {
        path: 'wizard/feature/bad-spells',
        grantRowId: 'spell-grant',
        referenceKind: 'spell',
        referenceId: 'missing-spell-id',
      },
    ])
    expect(inspection.rows.some((row) => row.occurrence.grant.kind === 'languageChoice')).toBe(
      false,
    )
  })
})
