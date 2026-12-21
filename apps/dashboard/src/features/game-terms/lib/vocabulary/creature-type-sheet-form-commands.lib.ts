import type { UseFormReturn } from 'react-hook-form'

import type { CreatureTypeVocabularyEntrySheetFormValues } from '@/features/vocabulary/lib/creature-type-vocabulary-entry-form.lib'

export type CreatureTypeRecommendationFieldKey =
  | 'languageAffinities'
  | 'monsterRecommendations.alignments'
  | 'monsterRecommendations.sizeIds'
  | 'monsterRecommendations.senseIds'
  | 'monsterRecommendations.skillRefs'
  | 'monsterRecommendations.breathWeaponRecommended'

export type CreatureTypeSheetFormCommands = {
  clearField: (field: CreatureTypeRecommendationFieldKey) => void
  restoreField: (field: CreatureTypeRecommendationFieldKey) => void
}

export type CreatureTypeSheetSeedDefaults = {
  languageAffinities: string[]
  monsterRecommendations: CreatureTypeVocabularyEntrySheetFormValues['monsterRecommendations']
}

export function createCreatureTypeSheetFormCommands(input: {
  form: UseFormReturn<CreatureTypeVocabularyEntrySheetFormValues>
  getSeedDefaults: () => CreatureTypeSheetSeedDefaults | undefined
}): CreatureTypeSheetFormCommands {
  const { form, getSeedDefaults } = input

  function clearField(field: CreatureTypeRecommendationFieldKey) {
    if (field === 'monsterRecommendations.breathWeaponRecommended') {
      form.setValue(field, false, { shouldDirty: true, shouldTouch: true })
      return
    }
    if (field === 'languageAffinities') {
      form.setValue(field, [], { shouldDirty: true, shouldTouch: true })
      return
    }
    form.setValue(field, [], { shouldDirty: true, shouldTouch: true })
  }

  function restoreField(field: CreatureTypeRecommendationFieldKey) {
    const seedDefaults = getSeedDefaults()
    if (!seedDefaults) return
    if (field === 'languageAffinities') {
      form.setValue(field, [...seedDefaults.languageAffinities], {
        shouldDirty: true,
        shouldTouch: true,
      })
      return
    }
    if (field === 'monsterRecommendations.breathWeaponRecommended') {
      form.setValue(field, seedDefaults.monsterRecommendations.breathWeaponRecommended, {
        shouldDirty: true,
        shouldTouch: true,
      })
      return
    }
    const key = field.replace(
      'monsterRecommendations.',
      '',
    ) as keyof CreatureTypeSheetSeedDefaults['monsterRecommendations']
    const seedValue = seedDefaults.monsterRecommendations[key]
    if (Array.isArray(seedValue)) {
      form.setValue(field, [...seedValue] as never, { shouldDirty: true, shouldTouch: true })
    }
  }

  return { clearField, restoreField }
}
