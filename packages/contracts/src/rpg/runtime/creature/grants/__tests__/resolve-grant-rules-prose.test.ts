import { describe, expect, it } from 'vitest'

import type { Equipment } from '../../../../content/equipment/body'
import { createEquipmentCatalogContext } from '../../../../content/equipment/equipment-catalog-context'
import { createSpellCatalogContext } from '../../../../content/spell/spell-catalog-context'
import type { Spell } from '../../../../content/spell/body'
import { grantGroupsSchema } from '../../../../content/lib/grants/grants'
import { resolveGrantRulesProse } from '../resolve-grant-rules-prose'

describe('resolveGrantRulesProse', () => {
  it('keeps every grant, each language, and the authored unlock', () => {
    const groups = grantGroupsSchema.parse([
      {
        id: 'initial',
        grants: [{ id: 'languages', kind: 'languages', languageIds: ['common', 'elvish'] }],
      },
      {
        id: 'later',
        unlock: { level: 3 },
        grants: [
          { id: 'resistances', kind: 'resistances', damageTypes: ['fire', 'cold'] },
          { id: 'sense', kind: 'sense', type: 'darkvision', range: 60 },
        ],
      },
    ])
    const text = resolveGrantRulesProse(groups)
      .prose.flat()
      .map((part) => (part.kind === 'text' ? part.value : part.label))
    expect(text).toHaveLength(3)
    expect(text[0]).toMatch(/Common.*Elvish/i)
    expect(text[1]).toMatch(/Level 3:.*Fire.*Cold/i)
    expect(text[2]).toMatch(/Level 3:.*Darkvision.*60/i)
  })
  it('retains other grant prose when spell catalog resolution fails', () => {
    const groups = grantGroupsSchema.parse([
      {
        id: 'grants',
        grants: [
          {
            id: 'spells',
            kind: 'spells',
            ability: 'int',
            spellIds: ['known-spell', 'removed-spell'],
            availability: 'always_prepared',
          },
          { id: 'languages', kind: 'languages', languageIds: ['common'] },
        ],
      },
    ])
    const catalog = createSpellCatalogContext({
      status: 'ready',
      spellsById: new Map([['known-spell', { name: 'Guidance' } as Spell]]),
    })
    const result = resolveGrantRulesProse(groups, { spellCatalog: catalog })
    expect(result.reason).toEqual({ code: 'missing-spell-reference' })
    const prose = JSON.stringify(result.prose)
    expect(prose).toMatch(/spell reference unavailable/i)
    expect(prose).toContain('Common')
    expect(prose).toContain('Guidance')
    expect(prose).not.toContain('removed-spell')
  })

  it('keeps resolved equipment and other grants when an authored option is removed', () => {
    const groups = grantGroupsSchema.parse([
      {
        grants: [
          {
            id: 'supplies',
            kind: 'equipment',
            grant: {
              kind: 'choice',
              choose: 1,
              pool: { source: 'explicit', equipmentSlugs: ['rope', 'removed-tool'] },
            },
          },
          { id: 'languages', kind: 'languages', languageIds: ['common'] },
        ],
      },
    ])
    const scope = { rulesetId: 'srd-cc-5.2.1', campaignId: 'campaign' }
    const catalog = createEquipmentCatalogContext({
      status: 'ready',
      scope,
      equipmentById: new Map([
        ['rope-id', { id: 'rope-id', slug: 'rope', name: 'Silk Rope' } as Equipment],
      ]),
    })
    const result = resolveGrantRulesProse(groups, { equipmentReferences: { catalog, scope } })
    expect(result.reason).toEqual({ code: 'missing-equipment-reference' })
    const prose = JSON.stringify(result.prose)
    expect(prose).toContain('Silk Rope')
    expect(prose).toContain('Equipment reference unavailable')
    expect(prose).toContain('Common')
    expect(prose).not.toContain('removed-tool')
  })

  it('shows every choice in an explicit proficiency pool', () => {
    const groups = grantGroupsSchema.parse([
      {
        grants: [
          {
            id: 'skills',
            kind: 'skillProficiency',
            grant: {
              kind: 'choice',
              choose: 1,
              pool: { source: 'explicit', skillIds: ['history', 'nature'] },
            },
          },
        ],
      },
    ])
    const { prose, reason } = resolveGrantRulesProse(groups)
    expect(reason).toBeUndefined()
    expect(JSON.stringify(prose)).toMatch(/chooses 1.*history and nature/i)
  })
})
