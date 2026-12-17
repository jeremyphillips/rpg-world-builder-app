import { describe, expect, it } from 'vitest'

import { DEFAULT_FIELD_SIZE } from '../field-sizing.variants'
import { resolvePrimitiveControlSize } from '../field-primitive-control-size.client'

describe('resolvePrimitiveControlSize', () => {
  it('uses DEFAULT_FIELD_SIZE when standalone and size omitted', () => {
    expect(resolvePrimitiveControlSize(undefined, undefined)).toBe(DEFAULT_FIELD_SIZE)
  })

  it('uses explicit size when standalone', () => {
    expect(resolvePrimitiveControlSize('sm', undefined)).toBe('sm')
  })

  it('ignores explicit size when a field root is present', () => {
    expect(resolvePrimitiveControlSize('lg', 'sm')).toBe('sm')
  })
})
