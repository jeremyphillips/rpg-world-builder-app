import { vocabularyStringSetsEqual } from '@rpg/contracts'

import type { CreatureTypeVocabularyEntrySheetFormValues } from './creature-type-vocabulary-entry-form.lib'

export const CREATURE_TYPE_SHEET_CHANGED_FIELD_LOAD_BLOCKED_MESSAGE =
  'Wait for the choices to load or try again before saving.' as const

export const CREATURE_TYPE_SHEET_DEFAULTS_UNAVAILABLE_MESSAGE =
  "Couldn't load the original suggestions." as const

export const CREATURE_TYPE_SHEET_UNAVAILABLE_DEFAULT_CHOICES_MESSAGE =
  'Some original choices are unavailable in this campaign.' as const

export function creatureTypeSheetLoadingFieldMessage(fieldNoun: string): string {
  return `Loading ${fieldNoun}…`
}

export function creatureTypeSheetLoadFailedFieldMessage(fieldNoun: string): string {
  return `Couldn't load ${fieldNoun}.`
}

export function creatureTypeSheetTryLoadingFieldAgainAccessibleName(fieldNoun: string): string {
  return `Try loading ${fieldNoun} again`
}

export type CreatureTypeSheetQueryReadiness = {
  sizeLoading: boolean
  sizeError: boolean
  senseLoading: boolean
  senseError: boolean
  skillLoading: boolean
  skillError: boolean
}

export function creatureTypeChangedFieldLoadBlocked(input: {
  baseline: CreatureTypeVocabularyEntrySheetFormValues
  values: CreatureTypeVocabularyEntrySheetFormValues
  readiness: CreatureTypeSheetQueryReadiness
}): boolean {
  const { baseline, values, readiness } = input
  const recBase = baseline.monsterRecommendations
  const rec = values.monsterRecommendations

  if (!vocabularyStringSetsEqual(recBase.sizeIds, rec.sizeIds)) {
    if (readiness.sizeLoading || readiness.sizeError) return true
  }
  if (!vocabularyStringSetsEqual(recBase.senseIds, rec.senseIds)) {
    if (readiness.senseLoading || readiness.senseError) return true
  }
  if (!vocabularyStringSetsEqual(recBase.skillRefs, rec.skillRefs)) {
    if (readiness.skillLoading || readiness.skillError) return true
  }

  return false
}

export function seedIdsRepresentableInOptions(
  seedIds: readonly string[],
  optionValues: ReadonlySet<string>,
): boolean {
  return seedIds.every((id) => optionValues.has(id))
}
