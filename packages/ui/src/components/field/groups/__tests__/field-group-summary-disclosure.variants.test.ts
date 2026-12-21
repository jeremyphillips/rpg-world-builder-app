import { describe, expect, it } from 'vitest'

import {
  fieldGroupSummaryDisclosurePanelClasses,
  fieldGroupSummaryPrimaryVariants,
  fieldGroupSummaryStatusLineVariants,
  resolveFieldGroupSummaryDisclosurePanelClasses,
} from '../field-group-summary-disclosure.variants'

describe('fieldGroupSummaryDisclosure copy variants', () => {
  it('uses ui-field-summary instead of residual text scale utilities', () => {
    expect(fieldGroupSummaryPrimaryVariants()).toBe('ui-field-summary')
    expect(fieldGroupSummaryStatusLineVariants()).toContain('ui-field-summary')
    expect(fieldGroupSummaryPrimaryVariants()).not.toMatch(/\btext-(xs|sm|md|base)\b/)
    expect(fieldGroupSummaryStatusLineVariants()).not.toMatch(/\btext-(xs|sm|md|base)\b/)
  })
})

describe('resolveFieldGroupSummaryDisclosurePanelClasses', () => {
  it('returns divider and padding classes by default', () => {
    expect(resolveFieldGroupSummaryDisclosurePanelClasses()).toBe(
      fieldGroupSummaryDisclosurePanelClasses,
    )
    expect(resolveFieldGroupSummaryDisclosurePanelClasses(true)).toContain(
      'ui-field-group-summary__divider',
    )
    expect(resolveFieldGroupSummaryDisclosurePanelClasses(true)).toContain('pt-3')
  })

  it('omits only the panel top border when panelDivider is false', () => {
    expect(resolveFieldGroupSummaryDisclosurePanelClasses(false)).toBe('pt-3')
    expect(resolveFieldGroupSummaryDisclosurePanelClasses(false)).not.toContain(
      'ui-field-group-summary__divider',
    )
  })
})
