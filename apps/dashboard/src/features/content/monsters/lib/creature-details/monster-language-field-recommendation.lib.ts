import type { FieldLayoutRecommendation } from '@rpg/ui'
import type { FieldOption } from '@rpg/ui/form'

import type { ContentFormCtx } from '../../../lib/forms/registry/content-form-registry'
import {
  resolveMonsterCreatureTypeComboboxAddRecommendation,
  resolveMonsterCreatureTypeLanguageAffinityIds,
  resolveMonsterCreatureTypeLanguageChoiceRecommendation,
} from './monster-creature-type-recommendations.lib'

export function buildMonsterLanguageComboboxFieldState(input: {
  ctx: ContentFormCtx
  creatureTypeId: string | undefined
  creatureTypeLabel: string | undefined
  languageOptions: readonly FieldOption[]
  selectedLanguageIds: readonly string[]
  onAddLanguage: (languageId: string) => void
}): { options: FieldOption[]; recommendation: FieldLayoutRecommendation | null } {
  const choice = resolveMonsterCreatureTypeLanguageChoiceRecommendation({
    ctx: input.ctx,
    creatureTypeId: input.creatureTypeId,
  })
  if (!choice || !input.creatureTypeLabel) {
    return { options: [...input.languageOptions], recommendation: null }
  }

  const configuredIds = resolveMonsterCreatureTypeLanguageAffinityIds(
    input.ctx.creatureTypeVocabulary,
    input.creatureTypeId,
  )

  return resolveMonsterCreatureTypeComboboxAddRecommendation({
    options: input.languageOptions,
    selectedIds: input.selectedLanguageIds,
    choice,
    configuredIds,
    creatureTypeLabel: input.creatureTypeLabel,
    onAdd: input.onAddLanguage,
    singleRemainingAsInline: true,
  })
}
