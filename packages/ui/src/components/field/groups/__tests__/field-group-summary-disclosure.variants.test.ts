import { describe, expect, it } from 'vitest'

import { fieldGroupSummaryStatusLineClasses } from '../field-group-summary-disclosure.variants'

describe('field group summary disclosure variants', () => {
  it('uses semantic summary scale instead of raw text utilities', () => {
    expect(fieldGroupSummaryStatusLineClasses).toContain('ui-field-summary')
    expect(fieldGroupSummaryStatusLineClasses).not.toMatch(/\btext-(xs|sm|md|base)\b/)
    expect('ui-field-summary').not.toMatch(/\btext-(xs|sm|md|base)\b/)
  })
})
