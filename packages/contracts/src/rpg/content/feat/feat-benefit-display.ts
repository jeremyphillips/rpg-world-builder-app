import { stripHtmlTags } from '../../../lib/strip-html-tags'

import type { FeatBenefit } from './index'

export const FEAT_BENEFIT_STOCK_INTRO_HTML = '<p>You gain the following benefits.</p>' as const

export function featBenefitDescriptionIsBlank(description?: string): boolean {
  return stripHtmlTags(description ?? '').trim().length === 0
}

export function activeFeatBenefitSections(benefit?: FeatBenefit): FeatBenefit['sections'] {
  return benefit?.sections ?? []
}

/**
 * Intro HTML for structured benefit sections. Description-only feats omit this;
 * callers keep using top-level `description` instead.
 */
export function resolveFeatBenefitIntroHtml(input: {
  description?: string
  benefit?: FeatBenefit
}): string | undefined {
  const sections = activeFeatBenefitSections(input.benefit)
  if (sections.length === 0) {
    return undefined
  }
  if (!featBenefitDescriptionIsBlank(input.description)) {
    return input.description
  }
  if (sections.length > 1) {
    return FEAT_BENEFIT_STOCK_INTRO_HTML
  }
  return undefined
}

/** Plain text for global search — intro plus section titles and bodies, or description-only prose. */
export function buildFeatBenefitSearchText(input: {
  description?: string
  benefit?: FeatBenefit
}): string {
  const sections = activeFeatBenefitSections(input.benefit)
  if (sections.length === 0) {
    return stripHtmlTags(input.description ?? '')
  }

  const parts: string[] = []
  const intro = resolveFeatBenefitIntroHtml(input)
  if (intro) {
    parts.push(stripHtmlTags(intro))
  }
  for (const section of sections) {
    if (section.name.trim()) {
      parts.push(section.name.trim())
    }
    if (section.description) {
      parts.push(stripHtmlTags(section.description))
    }
  }
  return parts.join(' ').replace(/\s+/g, ' ').trim()
}
