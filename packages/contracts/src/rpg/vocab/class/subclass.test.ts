import { describe, expect, it } from 'vitest'

import {
  getClassSubclassKindLabel,
  getClassSubclassLabel,
  getClassSubclassOptionalHeading,
  getClassSubclassSentenceForm,
} from './subclass'

describe('class subclass vocab', () => {
  it('exposes subclass labels for builder copy', () => {
    expect(getClassSubclassLabel()).toBe('Subclass')
    expect(getClassSubclassSentenceForm(1)).toBe('subclass')
    expect(getClassSubclassSentenceForm(2)).toBe('subclasses')
    expect(getClassSubclassKindLabel()).toBe('Subclass')
    expect(getClassSubclassOptionalHeading()).toBe('Subclass (optional)')
  })
})
