import { describe, expect, it } from 'vitest'

import { publishSupplementKeyBaseline } from './supplement-publish-invalid-issues.lib'

describe('publishSupplementKeyBaseline', () => {
  it('drops top-level keys registered through late baseline absorption', () => {
    const baseline = publishSupplementKeyBaseline(
      { name: 'Lich', movementAlternative: { modes: ['fly'], feet: 20 }, lair: { enabled: true } },
      new Set(['movementAlternative']),
    )
    expect(baseline).toEqual({ name: 'Lich', lair: { enabled: true } })
    expect(baseline).not.toHaveProperty('movementAlternative')
  })

  it('drops top-level keys for nested late baseline paths', () => {
    const baseline = publishSupplementKeyBaseline(
      { rows: [], notes: 'x' },
      new Set(['rows.0.items']),
    )
    expect(baseline).toEqual({ notes: 'x' })
    expect(baseline).not.toHaveProperty('rows')
  })
})
