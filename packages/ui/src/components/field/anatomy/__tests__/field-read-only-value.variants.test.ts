import { describe, expect, it } from 'vitest'

import { fieldReadOnlyValueVariants } from '../field-read-only-value.variants'

describe('fieldReadOnlyValueVariants', () => {
  it('emits read-only block and size modifiers without field-control classes', () => {
    const className = fieldReadOnlyValueVariants({ size: 'md' })
    expect(className).toContain('ui-field-read-only')
    expect(className).toContain('ui-field-read-only--md')
    expect(className).not.toContain('ui-field-control')
  })
})
