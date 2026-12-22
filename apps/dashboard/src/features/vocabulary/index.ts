export * from './sets'
export * from './fields'

export {
  useVocabularySet,
  useVocabularyMutations,
  vocabularySetQueryKey,
} from './hooks/use-vocabulary-set'
export { useVocabularySets } from './hooks/use-vocabulary-sets'
export { useVocabularyEntryUsage } from './hooks/use-vocabulary-entry-usage'
export { useCreatureTypeVocabulary } from './hooks/use-creature-type-vocabulary'
export { useDamageTypeVocabulary } from './hooks/use-damage-type-vocabulary'
export { useSenseVocabulary } from './hooks/use-sense-vocabulary'
export { useLanguageVocabulary } from './hooks/use-language-vocabulary'
export { useSpellSchoolVocabulary } from './hooks/use-spell-school-vocabulary'
export { useEditionPresetVocabulary } from './hooks/use-edition-preset-vocabulary'
export { useAttackResolutionModeVocabulary } from './hooks/use-attack-resolution-mode-vocabulary'
export { useSizeVocabulary } from './hooks/use-size-vocabulary'
export { useConditionVocabulary } from './hooks/use-condition-vocabulary'
export { useWeaponPropertyVocabulary } from './hooks/use-weapon-property-vocabulary'
export { useEquipmentCategoryVocabulary } from './hooks/use-equipment-category-vocabulary'
export { useVocabularySetMaps } from './hooks/use-vocabulary-set-maps'

export {
  buildLabelActiveVocabulary,
  buildLabelDescriptionActiveVocabulary,
  findVocabularyLabel,
  buildVocabularyFromSeedSet,
  type LabelDescriptionActiveVocabulary,
} from './lib/build-vocabulary-maps'
export {
  VOCABULARY_SOURCE_BADGE,
  VOCABULARY_SOURCE_LABELS,
  VOCABULARY_STATUS_LABELS,
  UNKNOWN_VOCABULARY_SET_MESSAGE,
  getVocabularySourceLabel,
  getVocabularyStatusLabel,
} from './lib/labels'
export { VOCABULARY_USAGE_REFERENCE_DISCLOSURE_LIMIT } from './lib/usage-references.constants'

export type { VocabularyEntryFormValues } from './lib/vocabulary-entry-form-fields'
export {
  buildVocabularyEntrySheetFields,
  vocabularyEntrySheetFormSchema,
  vocabularyAvailableFromStatus,
  type VocabularyEntrySheetFormValues,
} from './lib/vocabulary-entry-form-fields'
export {
  getVocabularyEntryFormDefinition,
  type VocabularyEntryFormDefinition,
} from './lib/vocabulary-entry-form-registry'
export {
  buildVocabularyEntrySheetDefaultValues,
  requireVocabularyEntryFormDefinition,
  resolveVocabularyEntrySheetHeadline,
  submitVocabularyEntrySheet,
  type VocabularyEntrySheetSubmitResult,
} from './lib/vocabulary-entry-sheet.lib'

export {
  fetchVocabularyDeleteAvailability,
  fetchVocabularyDisableAvailability,
  fetchVocabularyDisableAvailabilityBatch,
  updateVocabularyEntry,
} from './api/vocabulary-api'

export { useCreatureFamilyVocabulary } from './hooks/use-creature-family-vocabulary'
export * from './lib/sets/creature-families'
export {
  CREATURE_TYPE_CONCURRENT_SAVE_MESSAGE,
  CREATURE_TYPE_CREATE_HEADLINE,
  creatureTypeVocabularyEntrySheetFormSchema,
  mapCreatureTypeEntryToSheetValues,
  seedMonsterRecommendationsFromCatalog,
} from './lib/creature-type-vocabulary-entry-form.lib'
export type { CreatureTypeVocabularyEntrySheetFormValues } from './lib/creature-type-vocabulary-entry-form.lib'
export {
  CREATURE_TYPE_SHEET_DEFAULTS_UNAVAILABLE_MESSAGE,
  CREATURE_TYPE_SHEET_UNAVAILABLE_DEFAULT_CHOICES_MESSAGE,
  creatureTypeChangedFieldLoadBlocked,
  creatureTypeSheetLoadFailedFieldMessage,
  creatureTypeSheetLoadingFieldMessage,
  creatureTypeSheetTryLoadingFieldAgainAccessibleName,
  seedIdsRepresentableInOptions,
} from './lib/creature-type-vocabulary-entry-sheet-copy.lib'
export type { CreatureTypeSheetQueryReadiness } from './lib/creature-type-vocabulary-entry-sheet-copy.lib'
