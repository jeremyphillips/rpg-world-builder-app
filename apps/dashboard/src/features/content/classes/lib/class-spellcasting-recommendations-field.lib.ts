import {
  getContentTypeSentenceForm,
  getSpellCollectionKindLabel,
  getSpellCollectionKindSentenceForm,
  type Spell,
  type SpellRecommendation,
} from '@rpg/contracts'

import { toSpellReferenceFieldOptions } from '../../lib/form-options/content-field-option.lib'

export const SPELLCASTING_RECOMMENDATION_TARGET_LABELS = {
  cantrips: getSpellCollectionKindLabel('cantrips'),
  level1Plus: getContentTypeSentenceForm('spells', 2),
} as const

export const SPELLCASTING_RECOMMENDATION_CANTRIPS_PLACEHOLDER = `Choose ${getSpellCollectionKindSentenceForm('cantrips', 2)}`

export const SPELLCASTING_RECOMMENDATION_LEVEL1_PLACEHOLDER = `Choose ${getContentTypeSentenceForm('spells', 2)}`

export const SPELLCASTING_RECOMMENDATIONS_SECTION_HINT =
  'Recommended starting spells appear as badges in the character builder spell picker. They do not grant spells or change quotas.'

export function spellOptionsForRecommendationTarget(
  spells: readonly Spell[] | undefined,
  target: SpellRecommendation['target'],
  maxSelectableSpellLevel = 1,
) {
  const filtered = (spells ?? []).filter((spell) => {
    if (target === 'cantrips') return spell.level === 0
    return spell.level >= 1 && spell.level <= maxSelectableSpellLevel
  })

  return toSpellReferenceFieldOptions(filtered)
}

export function readRecommendationSpellIds(
  recommendations: SpellRecommendation[] | undefined,
  target: SpellRecommendation['target'],
): string[] {
  return recommendations?.find((entry) => entry.target === target)?.spellIds ?? []
}

export function upsertRecommendationSpellIds(
  recommendations: SpellRecommendation[] | undefined,
  target: SpellRecommendation['target'],
  spellIds: string[],
): SpellRecommendation[] | undefined {
  const next = [...(recommendations ?? [])].filter((entry) => entry.target !== target)
  if (spellIds.length > 0) {
    next.push({
      target,
      spellIds,
    })
  }
  return next.length > 0 ? next : undefined
}
