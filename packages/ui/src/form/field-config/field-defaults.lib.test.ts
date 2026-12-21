import { describe, expect, it } from 'vitest'

import type { JoinedPairFieldConfig } from './composite-fields.types'
import { buildDefaultValues } from './field-defaults.lib'

const optionalClearableJoinedPair: JoinedPairFieldConfig = {
  type: 'joinedPair',
  label: 'Range',
  start: {
    kind: 'select',
    name: 'communication.telepathy',
    options: [{ value: 60, label: '60' }],
    clearable: true,
    ariaLabel: 'Range value',
  },
  end: {
    kind: 'label',
    text: 'ft.',
    ariaLabel: 'feet',
  },
}

describe('buildDefaultValues', () => {
  it('keeps optional parents absent when their controls omit implicit defaults', () => {
    expect(
      buildDefaultValues([
        { type: 'select', name: 'optional.choice', label: 'Choice', omitImplicitDefault: true },
      ]),
    ).toEqual({})
  })

  it('nests dotted joined-pair paths and omits optional clearable select defaults', () => {
    expect(buildDefaultValues([optionalClearableJoinedPair])).toEqual({})
  })
})
