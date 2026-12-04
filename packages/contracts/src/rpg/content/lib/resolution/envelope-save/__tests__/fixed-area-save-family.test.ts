import { describe, expect, it } from 'vitest'

import {
  coerceRegisteredFixedAreaSaveResolution,
  isFixedAreaSaveFamily,
  registerFixedAreaSaveFamily,
} from '../fixed-area-save-family'

describe('fixed area save family registration', () => {
  it('tracks registered families and coerces draft resolution toward self', () => {
    registerFixedAreaSaveFamily('coerce-probe-family')
    expect(isFixedAreaSaveFamily('coerce-probe-family')).toBe(true)
    expect(isFixedAreaSaveFamily('other-family')).toBe(false)

    const coerced = coerceRegisteredFixedAreaSaveResolution({
      selectionMode: 'targets',
      target: { kind: 'creature', count: 1, proximity: { kind: 'reach' } },
      origin: { kind: 'self' },
      areaOfEffect: { shape: 'cone', length: { value: 15, unit: 'ft' } },
      occupantRequirements: [{ kind: 'written', text: 'demon' }],
    })
    expect(coerced).toMatchObject({
      selectionMode: 'self',
      areaOfEffect: { shape: 'cone', length: { value: 15, unit: 'ft' } },
      occupantRequirements: [{ kind: 'written', text: 'demon' }],
    })
    expect(coerced).not.toHaveProperty('target')
    expect(coerced).not.toHaveProperty('origin')
  })
})
