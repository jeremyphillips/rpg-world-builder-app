import { describe, expect, it } from 'vitest'

import { fieldArrayItemVariants } from '../field.variants'

describe('fieldArrayItemVariants', () => {
  it('emits the semantic array item shell without utility chrome', () => {
    const className = fieldArrayItemVariants()
    expect(className).toBe('ui-field-array-item')
    expect(className).not.toContain('rounded-md')
    expect(className).not.toContain('border-border')
  })
})
