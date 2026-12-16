import { describe, expect, it } from 'vitest'

import { fieldHintPresentationVariants } from '../field.variants'

describe('fieldHintPresentationVariants', () => {
  it('emits ui-field-hint without typography utilities', () => {
    expect(fieldHintPresentationVariants()).toBe('ui-field-hint')
    expect(fieldHintPresentationVariants({ withIcon: false })).toBe('ui-field-hint')
  })

  it('adds with-icon modifier when hintIcon is info', () => {
    expect(fieldHintPresentationVariants({ withIcon: true })).toBe(
      'ui-field-hint ui-field-hint--with-icon',
    )
  })
})
