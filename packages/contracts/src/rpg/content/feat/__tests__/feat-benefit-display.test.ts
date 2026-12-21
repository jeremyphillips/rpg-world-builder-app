import { describe, expect, it } from 'vitest'

import {
  FEAT_BENEFIT_STOCK_INTRO_HTML,
  buildFeatBenefitSearchText,
  resolveFeatBenefitIntroHtml,
} from '../feat-benefit-display'

const twoSections = {
  sections: [
    { id: 'a', name: 'Initiative Proficiency', description: '<p>When you roll Initiative…</p>' },
    { id: 'b', name: 'Ability Score Increase', description: '<p>Increase a score by 1.</p>' },
  ],
} as const

describe('resolveFeatBenefitIntroHtml', () => {
  it('returns stock intro when multiple sections have no custom description', () => {
    expect(resolveFeatBenefitIntroHtml({ benefit: twoSections })).toBe(
      FEAT_BENEFIT_STOCK_INTRO_HTML,
    )
  })

  it('uses custom description as intro and never emits stock sentence', () => {
    const custom = '<p>Custom lead-in.</p>'
    expect(resolveFeatBenefitIntroHtml({ description: custom, benefit: twoSections })).toBe(custom)
  })

  it('omits stock intro for a single section', () => {
    expect(
      resolveFeatBenefitIntroHtml({
        benefit: { sections: [{ id: 'a', name: 'Only benefit', description: '<p>Body</p>' }] },
      }),
    ).toBeUndefined()
  })

  it('returns undefined without structured sections', () => {
    expect(resolveFeatBenefitIntroHtml({ description: '<p>Standalone prose.</p>' })).toBeUndefined()
  })
})

describe('buildFeatBenefitSearchText', () => {
  it('indexes section titles and bodies with stock intro when appropriate', () => {
    const text = buildFeatBenefitSearchText({ benefit: twoSections })
    expect(text).toContain('You gain the following benefits')
    expect(text).toContain('Initiative Proficiency')
    expect(text).toContain('When you roll Initiative')
  })

  it('falls back to description-only search text', () => {
    expect(buildFeatBenefitSearchText({ description: '<p>Alert senses.</p>' })).toBe(
      'Alert senses.',
    )
  })
})
