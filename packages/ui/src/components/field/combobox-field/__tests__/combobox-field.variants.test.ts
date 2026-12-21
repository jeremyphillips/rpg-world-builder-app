import { describe, expect, it } from 'vitest'

import { comboboxTriggerValueTextClasses } from '../combobox-field.variants'

describe('comboboxTriggerValueTextClasses', () => {
  it('keeps truncate layout without duplicating trigger type scale', () => {
    expect(comboboxTriggerValueTextClasses('md')).toBe('min-w-0 truncate')
    expect(comboboxTriggerValueTextClasses('sm')).not.toMatch(/\btext-(xs|sm|md|base)\b/)
  })
})
