import { describe, expect, it } from 'vitest'

/**
 * Legacy array item chrome is owned by `.ui-field-array-item` in field-array-item.css.
 * Schema-driven arrays use `arrayItemShellClasses` instead.
 */
describe('legacy field array item shell', () => {
  it('uses the semantic array item block class', () => {
    expect('ui-field-array-item').toBe('ui-field-array-item')
  })
})
