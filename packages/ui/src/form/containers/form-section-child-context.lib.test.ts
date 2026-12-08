import { describe, expect, it } from 'vitest'

import type { ArrayConfig } from '../field-config'
import { DEFAULT_FORM_DENSITY } from '../form-density'
import { buildArraySectionContexts } from './form-section-child-context.lib'

const baseArray: ArrayConfig = {
  kind: 'array',
  name: 'effects',
  heading: { label: 'On hit' },
  fields: [{ type: 'text', name: 'label', label: 'Label' }],
}

describe('buildArraySectionContexts', () => {
  it('uses compact item density with comfortable section presentation when density is omitted', () => {
    const parent = {
      depth: 0,
      namedGroupDepth: 0,
      density: DEFAULT_FORM_DENSITY,
    }
    const { presentation, body } = buildArraySectionContexts(parent, 0, baseArray)

    expect(presentation.density).toBe('comfortable')
    expect(body.density).toBe('compact')
    expect(body.defaultControlSize).toBe('sm')
  })

  it('aligns item and section presentation when array density is explicit', () => {
    const parent = {
      depth: 0,
      namedGroupDepth: 0,
      density: 'comfortable' as const,
    }
    const { presentation, body } = buildArraySectionContexts(parent, 0, {
      ...baseArray,
      density: 'comfortable',
    })

    expect(presentation.density).toBe('comfortable')
    expect(body.density).toBe('comfortable')
    expect(body.defaultControlSize).toBeUndefined()
  })
})
