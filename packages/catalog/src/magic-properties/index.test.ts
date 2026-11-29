import { describe, expect, it } from 'vitest'

import { createMagicPropertyDefinitionProvider, loadSeedMagicProperties } from './index'

describe('magic properties seed', () => {
  it('loads enhancement presets and the configurable on-hit weapon property for srd-cc-5.2.1', () => {
    const rows = loadSeedMagicProperties('srd-cc-5.2.1')
    expect(rows).toHaveLength(10)
    expect(rows.filter((row) => row.category === 'enhancement')).toHaveLength(9)
    expect(rows.find((row) => row.id === 'srd-cc-5.2.1:weapon-on-hit-effects')).toMatchObject({
      configuration: { kind: 'on-hit' },
      appliesTo: ['weapon'],
    })
  })

  it('resolves presets by id through the provider', () => {
    const provider = createMagicPropertyDefinitionProvider('srd-cc-5.2.1')
    expect(provider('srd-cc-5.2.1:weapon-enhancement-1')?.name).toBe('Enhancement +1')
    expect(provider('srd-cc-5.2.1:weapon-on-hit-effects')?.name).toBe('On-hit effects')
    expect(provider('missing-id')).toBeUndefined()
  })
})
