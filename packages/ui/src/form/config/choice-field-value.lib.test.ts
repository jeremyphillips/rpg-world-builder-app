import { describe, expect, it } from 'vitest'

import {
  coerceStoredChoiceValue,
  isMultiChoiceField,
  persistChoiceFieldValue,
} from './choice-field-value.lib'

describe('choice-field-value.lib', () => {
  it('treats omitted multiple as multi-select', () => {
    expect(isMultiChoiceField(undefined)).toBe(true)
    expect(isMultiChoiceField(true)).toBe(true)
    expect(isMultiChoiceField(false)).toBe(false)
  })

  it('coerces single-select stored arrays to one scalar string', () => {
    expect(coerceStoredChoiceValue(false, ['piercing', 'acid'], '')).toBe('piercing')
    expect(coerceStoredChoiceValue(false, ['piercing'], '')).toBe('piercing')
    expect(coerceStoredChoiceValue(false, 'fire', '')).toBe('fire')
  })

  it('keeps optional single-select empty values undefined for optional enums', () => {
    expect(coerceStoredChoiceValue(false, undefined, undefined)).toBeUndefined()
    expect(coerceStoredChoiceValue(false, null, undefined)).toBeUndefined()
    expect(coerceStoredChoiceValue(false, [], undefined)).toBeUndefined()
    expect(coerceStoredChoiceValue(false, undefined, '')).toBe('')
  })

  it('uses an empty array when multi-select emptyValue is undefined', () => {
    expect(coerceStoredChoiceValue(true, undefined, undefined)).toEqual([])
    expect(coerceStoredChoiceValue(true, null, undefined)).toEqual([])
  })

  it('filters non-strings from multi-select stored values', () => {
    expect(coerceStoredChoiceValue(true, ['acid', 1, null, 'fire', { id: 'cold' }], [])).toEqual([
      'acid',
      'fire',
    ])
  })

  it('persists scalar emissions for single-select combobox', () => {
    expect(persistChoiceFieldValue(false, 'piercing')).toBe('piercing')
    expect(persistChoiceFieldValue(false, ['piercing', 'acid'])).toBe('piercing')
    expect(persistChoiceFieldValue(false, [])).toBe('')
  })

  it('persists string[] emissions for multi-select combobox and chips', () => {
    expect(persistChoiceFieldValue(true, ['acid', 'fire'])).toEqual(['acid', 'fire'])
    expect(
      persistChoiceFieldValue(true, ['grappling', 0, 'grappled-by'] as unknown as string[]),
    ).toEqual(['grappling', 'grappled-by'])
  })
})
