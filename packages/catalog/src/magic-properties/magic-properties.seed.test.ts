import { describe, expect, it } from 'vitest'

import { createMagicPropertyDefinitionProvider, loadSeedMagicProperties } from './index'

describe('magic properties seed', () => {
  it('loads nine enhancement presets and one configurable on-hit property for srd-cc-5.2.1', () => {
    const rows = loadSeedMagicProperties('srd-cc-5.2.1')
    expect(rows).toHaveLength(10)
    expect(rows.filter((row) => row.category === 'enhancement')).toHaveLength(9)
  })

  it('resolves presets by id through the provider', () => {
    const provider = createMagicPropertyDefinitionProvider('srd-cc-5.2.1')
    expect(provider('srd-cc-5.2.1:weapon-enhancement-1')?.name).toBe('Enhancement +1')
    expect(provider('missing-id')).toBeUndefined()
  })
})
