import { describe, expect, it } from 'vitest'

import { loadResolvedSeedSubclasses } from '@rpg/catalog/classes'

import { loadRulesetCharacterBuildCatalog } from './load-ruleset-character-build-catalog.lib'

describe('loadRulesetCharacterBuildCatalog', () => {
  it('loads seed subclasses alongside other builder collections', () => {
    const catalog = loadRulesetCharacterBuildCatalog('srd-cc-5.2.1')

    expect(catalog.subclasses).toEqual(loadResolvedSeedSubclasses('srd-cc-5.2.1'))
    expect(catalog.subclasses!.length).toBeGreaterThan(0)
    expect(catalog.classes.length).toBeGreaterThan(0)
  })
})
