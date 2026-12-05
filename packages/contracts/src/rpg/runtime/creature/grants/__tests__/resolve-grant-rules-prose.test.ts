import { describe, expect, it } from 'vitest'

import { createSpellCatalogContext } from '../../../../content/spell/spell-catalog-context'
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
      .flat()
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
            spellIds: ['removed-spell'],
            availability: 'always_prepared',
          },
          { id: 'languages', kind: 'languages', languageIds: ['common'] },
        ],
      },
    ])
    const catalog = createSpellCatalogContext({ status: 'ready', spellsById: new Map() })
    const prose = JSON.stringify(resolveGrantRulesProse(groups, catalog))
    expect(prose).toMatch(/spell reference unavailable/i)
    expect(prose).toContain('Common')
    expect(prose).not.toContain('removed-spell')
  })
})
