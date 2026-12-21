import type { Feat } from '@rpg/contracts'
import {
  activeFeatBenefitSections,
  FEAT_PART_ENTRIES,
  formatRequirementExpression,
  getFeatCategoryEntry,
  getFeatCategoryLabel,
  resolveFeatBenefitIntroHtml,
} from '@rpg/contracts'

import type { ContentStatRowData } from '../../lib/detail/metadata/content-stat-rows'

export type FeatBenefitSectionDetail = {
  id: string
  name: string
  descriptionHtml?: string
}

export type FeatDetailViewModel = {
  statRows: ContentStatRowData[]
  /** Description-only benefit prose when no structured sections are stored. */
  description?: string
  benefitIntroHtml?: string
  benefitSections?: FeatBenefitSectionDetail[]
  repeatableNotes?: string
}

function buildFeatStatRows(feat: Feat): ContentStatRowData[] {
  const rows: ContentStatRowData[] = [
    {
      label: 'Category',
      value: getFeatCategoryLabel(feat.category),
      info: getFeatCategoryEntry(feat.category)?.description,
      infoAriaLabel: `About ${getFeatCategoryLabel(feat.category)}`,
    },
  ]

  if (feat.prerequisite) {
    rows.push({
      label: 'Prerequisite',
      value: formatRequirementExpression(feat.prerequisite),
    })
  }

  rows.push({
    label: 'Repeatable',
    value: feat.repeatable.allowed ? 'Yes' : 'No',
    info: FEAT_PART_ENTRIES.repeatable.description,
    infoPlacement: 'label',
  })

  return rows
}

export function buildFeatDetailViewModel(feat: Feat): FeatDetailViewModel {
  const sections = activeFeatBenefitSections(feat.benefit)
  const repeatableNotes =
    feat.repeatable.allowed && feat.repeatable.notes ? feat.repeatable.notes : undefined

  if (sections.length === 0) {
    return {
      statRows: buildFeatStatRows(feat),
      description: feat.description || undefined,
      repeatableNotes,
    }
  }

  return {
    statRows: buildFeatStatRows(feat),
    benefitIntroHtml: resolveFeatBenefitIntroHtml(feat),
    benefitSections: sections.map((section) => ({
      id: section.id,
      name: section.name,
      descriptionHtml: section.description || undefined,
    })),
    repeatableNotes,
  }
}

/** Suffix stripped from category labels in overview tables (e.g. "Origin Feat" → "Origin"). */
const FEAT_CATEGORY_TABLE_SUFFIX = ' Feat'

/** Category label for feat overview tables — omits the trailing " Feat" suffix. */
export function formatFeatCategoryTableLabel(category: Feat['category']): string {
  const label = getFeatCategoryLabel(category)
  return label.endsWith(FEAT_CATEGORY_TABLE_SUFFIX)
    ? label.slice(0, -FEAT_CATEGORY_TABLE_SUFFIX.length)
    : label
}

/** Short prerequisite label for overview tables. */
export function formatFeatPrerequisiteSummary(feat: Feat): string {
  if (!feat.prerequisite) return '—'
  return formatRequirementExpression(feat.prerequisite, { abilityDisplay: 'id' })
}
