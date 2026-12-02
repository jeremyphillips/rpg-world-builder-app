import { describe, expect, it } from 'vitest'

import { fieldHintTypographyVariants } from './field.variants'

describe('fieldHintTypographyVariants', () => {
  it('maps xs and sm to compact field-hint utilities', () => {
    expect(fieldHintTypographyVariants({ size: 'xs' })).toBe(
      'text-style-field-hint text-style-field-hint--sm',
    )
    expect(fieldHintTypographyVariants({ size: 'sm' })).toBe(
      'text-style-field-hint text-style-field-hint--sm',
    )
  })

  it('maps md and lg to standard field-hint utilities', () => {
    expect(fieldHintTypographyVariants({ size: 'md' })).toBe(
      'text-style-field-hint text-style-field-hint--md',
    )
    expect(fieldHintTypographyVariants({ size: 'lg' })).toBe(
      'text-style-field-hint text-style-field-hint--md',
    )
  })

  it('defaults to md', () => {
    expect(fieldHintTypographyVariants()).toBe('text-style-field-hint text-style-field-hint--md')
  })
})
