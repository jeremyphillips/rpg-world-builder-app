import { describe, expect, it } from 'vitest'

import { buildFieldRootContextValue } from '../field-root.lib'

describe('buildFieldRootContextValue', () => {
  it('keeps aria-invalid without mounting inline error ids when only invalid is set', () => {
    const value = buildFieldRootContextValue({
      controlId: 'name',
      invalid: true,
      hintPosition: 'below-label',
      size: 'md',
      required: false,
      hasDerivedMeta: false,
      autoRowIntrinsicSizing: false,
    })

    expect(value.hasError).toBe(true)
    expect(value.hasErrorMessage).toBe(false)
    expect(value.describedBy).toBeUndefined()
  })

  it('wires error id into describedBy when inline copy is present', () => {
    const value = buildFieldRootContextValue({
      controlId: 'name',
      error: 'Required.',
      invalid: true,
      hintPosition: 'below-label',
      size: 'md',
      required: false,
      hasDerivedMeta: false,
      autoRowIntrinsicSizing: false,
    })

    expect(value.hasError).toBe(true)
    expect(value.hasErrorMessage).toBe(true)
    expect(value.describedBy).toBe('name-error')
  })
})
