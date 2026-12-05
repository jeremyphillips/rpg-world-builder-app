import { describe, expect, it } from 'vitest'

import {
  coerceRegisteredFixedAreaSaveResolution,
  isMonsterFixedAreaSaveFamily,
} from '../fixed-area-save-family'

describe('fixed area save family registration', () => {
  it('tracks registered families and coerces draft resolution toward self', () => {
    expect(isMonsterFixedAreaSaveFamily('breath-weapon')).toBe(true)
    expect(isMonsterFixedAreaSaveFamily('other-family')).toBe(false)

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
