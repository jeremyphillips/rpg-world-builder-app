import { describe, expect, it } from 'vitest'

import { fieldDigitWidthVariants, resolveDigitInlineSizeClasses } from '../field-digit-metrics'
import { fieldControlSizeClasses, fieldDigitSizeClasses } from '../field-sizing.variants'
import {
  resolveFieldGroupInputSegmentClasses,
  resolveFieldGroupInputSegmentDigitsTrailingClass,
} from '../../groups/field-group.styles'

describe('fieldDigitWidthVariants', () => {
  it('uses literal N*1ch calc classes for every size and digit slot', () => {
    expect(fieldDigitWidthVariants.md[5]).toBe('w-[calc(5*1ch+2.75rem)]')
    expect(fieldDigitWidthVariants.md[4]).toBe('w-[calc(4*1ch+2.75rem)]')
    expect(fieldDigitWidthVariants.sm[5]).toBe('w-[calc(5*1ch+2.625rem)]')
    expect(fieldDigitWidthVariants.lg[5]).toBe('w-[calc(5*1ch+3.5rem)]')
  })

  it('emits matching width and min-width from one digit formula', () => {
    const classes = resolveDigitInlineSizeClasses(3, 'md')
    expect(classes).toContain('w-[calc(3*1ch+2.75rem)]')
    expect(classes).toContain('min-w-[calc(3*1ch+2.75rem)]')
  })

  it('centralizes md control, grouped segment, and digit sizing classes', () => {
    expect(fieldControlSizeClasses.md).toBe('ui-field-control--md')
    expect(resolveFieldGroupInputSegmentClasses('md')).toContain('ui-field-group__input-segment')
    expect(resolveFieldGroupInputSegmentClasses('md')).toContain('ui-field-group--md')
    expect(resolveFieldGroupInputSegmentDigitsTrailingClass('md')).toBe(
      'ui-field-group__input-segment--digits-md',
    )
    expect(fieldDigitSizeClasses.md).toBe('ui-field-control--digits-md')
  })
})
