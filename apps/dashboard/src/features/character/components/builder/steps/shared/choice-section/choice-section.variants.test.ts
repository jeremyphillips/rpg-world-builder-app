import { describe, expect, it } from 'vitest'

import { choiceBlockRowDividerClasses } from './choice-block-row.variants'
import { choiceSectionDividerClasses } from './choice-section.variants'

function expectBuilderDividerOnly(classes: string) {
  const tokens = classes.split(/\s+/).filter(Boolean)
  expect(tokens).toContain('dash-builder-divider')
  expect(tokens).not.toContain('border-t')
  expect(tokens).not.toContain('border-border')
}

describe('choice section divider classes', () => {
  it('choiceSectionDividerClasses uses dash-builder-divider instead of border utilities', () => {
    expectBuilderDividerOnly(choiceSectionDividerClasses)
  })

  it('choiceBlockRowDividerClasses uses dash-builder-divider instead of border utilities', () => {
    expectBuilderDividerOnly(choiceBlockRowDividerClasses)
  })
})
