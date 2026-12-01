import { describe, expect, it } from 'vitest'

import { areaGeometryDraftSchema, areaGeometrySchema } from './area-geometry'

describe('areaGeometryDraftSchema', () => {
  it('accepts a shape without dimensions on draft but not on publish', () => {
    const shapeOnly = { shape: 'emanation' as const }
    expect(areaGeometryDraftSchema.safeParse(shapeOnly).success).toBe(true)
    expect(areaGeometrySchema.safeParse(shapeOnly).success).toBe(false)
  })

  it('drops empty joined-pair distance shells left by authoring forms', () => {
    const fromForm = {
      shape: 'emanation' as const,
      radius: { unit: 'ft', value: undefined },
      length: { unit: 'ft', value: undefined },
    }
    expect(areaGeometryDraftSchema.safeParse(fromForm).success).toBe(true)
    expect(areaGeometryDraftSchema.parse(fromForm)).toEqual({ shape: 'emanation' })
  })
})
