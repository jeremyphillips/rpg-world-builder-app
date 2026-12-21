import { describe, expect, it } from 'vitest'

import { fieldControlBandVariants } from '../field-control-band.variants'
import type { FieldSizeToken } from '../field-sizing.variants'

const SIZES: FieldSizeToken[] = ['xs', 'sm', 'md', 'lg']

const SIZE_MODIFIERS: Record<FieldSizeToken, string> = {
  xs: 'ui-field-control-band--xs',
  sm: 'ui-field-control-band--sm',
  md: 'ui-field-control-band--md',
  lg: 'ui-field-control-band--lg',
}

describe('fieldControlBandVariants', () => {
  it.each(SIZES)('single-line %s applies semantic block, size, and band modifiers', (size) => {
    const className = fieldControlBandVariants({ size, band: 'single-line' })
    expect(className).toContain('ui-field-control-band')
    expect(className).toContain('ui-field-control-band--single-line')
    expect(className).toContain(SIZE_MODIFIERS[size])
    expect(className).not.toContain('ui-field-control-band--content-sized')
    for (const other of SIZES) {
      if (other === size) continue
      expect(className).not.toContain(SIZE_MODIFIERS[other])
    }
  })

  it.each(SIZES)('content-sized %s emits band and size without single-line rhythm', (size) => {
    const className = fieldControlBandVariants({ size, band: 'content-sized' })
    expect(className).toContain('ui-field-control-band')
    expect(className).toContain('ui-field-control-band--content-sized')
    expect(className).toContain(SIZE_MODIFIERS[size])
    expect(className).not.toContain('ui-field-control-band--single-line')
    expect(className).not.toContain('min-h-6')
    expect(className).not.toContain('min-h-8')
    expect(className).not.toContain('min-h-9')
    expect(className).not.toContain('min-h-11')
  })
})
