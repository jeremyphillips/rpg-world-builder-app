import {
  getSeedCreatureTypeLanguageAffinities,
  getSeedCreatureTypeMonsterRecommendations,
} from '@rpg/catalog/vocabulary'
import {
  CREATURE_TYPE_SET_ID,
  monsterActionFamilySetsEqual,
  type MonsterRecommendationsPatch,
  type MonsterActionFamilyRecommendation,
  type SystemRulesetId,
  type UpdateVocabularyEntryInput,
  type VocabularyOptionSetId,
  type VocabularySystemEntryPatchEntry,
  vocabularyStringSetsEqual,
} from '@rpg/contracts'

export const vocabularySetsEqual = vocabularyStringSetsEqual

type RecommendationField = keyof MonsterRecommendationsPatch

const RECOMMENDATION_FIELDS = [
  'alignments',
  'sizeIds',
  'senseIds',
  'skillRefs',
  'actionFamilies',
] as const satisfies readonly RecommendationField[]

export function assertCreatureTypeMetadataSetOnly(
  setId: VocabularyOptionSetId,
  patch: Pick<UpdateVocabularyEntryInput, 'languageAffinities' | 'monsterRecommendations'>,
): void {
  if (patch.languageAffinities === undefined && patch.monsterRecommendations === undefined) {
    return
  }

  if (setId !== CREATURE_TYPE_SET_ID) {
    throw new Error(
      'languageAffinities and monsterRecommendations are only supported for creature-types vocabulary entries.',
    )
  }
}

/** @deprecated Use {@link assertCreatureTypeMetadataSetOnly}. */
export function assertCreatureTypeLanguageAffinitiesSetOnly(
  setId: VocabularyOptionSetId,
  languageAffinities: string[] | undefined,
): void {
  assertCreatureTypeMetadataSetOnly(setId, { languageAffinities })
}

function recommendationFieldEquals(
  field: RecommendationField,
  submitted: NonNullable<MonsterRecommendationsPatch[RecommendationField]>,
  seedValue: NonNullable<MonsterRecommendationsPatch[RecommendationField]> | undefined,
): boolean {
  if (seedValue === undefined) {
    return false
  }

  if (field === 'actionFamilies') {
    return monsterActionFamilySetsEqual(
      submitted as MonsterActionFamilyRecommendation[],
      seedValue as MonsterActionFamilyRecommendation[],
    )
  }

  return vocabularyStringSetsEqual(submitted as readonly string[], seedValue as readonly string[])
}

/** Omits patch key when system entry chips still match seed affinities. */
export function normalizeSystemCreatureTypeLanguageAffinitiesPatch(
  rulesetId: SystemRulesetId,
  entryId: string,
  submitted: string[] | undefined,
): Pick<UpdateVocabularyEntryInput, 'languageAffinities'> {
  if (submitted === undefined) {
    return {}
  }

  const seedAffinities = getSeedCreatureTypeLanguageAffinities(rulesetId, entryId)
  if (vocabularyStringSetsEqual(submitted, seedAffinities)) {
    return {}
  }

  return { languageAffinities: submitted }
}

export function normalizeSystemCreatureTypeMonsterRecommendationsPatch(
  rulesetId: SystemRulesetId,
  entryId: string,
  submitted: MonsterRecommendationsPatch | undefined,
): Pick<UpdateVocabularyEntryInput, 'monsterRecommendations'> {
  if (submitted === undefined) {
    return {}
  }

  const seedRecommendations = getSeedCreatureTypeMonsterRecommendations(rulesetId, entryId) ?? {}
  const normalized: MonsterRecommendationsPatch = { ...submitted }

  for (const field of RECOMMENDATION_FIELDS) {
    const value = submitted[field]
    if (value === undefined) {
      delete normalized[field]
      continue
    }

    const seedValue = seedRecommendations[field]
    if (recommendationFieldEquals(field, value, seedValue)) {
      delete normalized[field]
    }
  }

  if (Object.keys(normalized).length === 0) {
    return {}
  }

  return { monsterRecommendations: normalized }
}

export function mergeSystemEntryLanguageAffinitiesPatch(
  rulesetId: SystemRulesetId,
  entryId: string,
  existing: VocabularySystemEntryPatchEntry,
  submitted: string[] | undefined,
): VocabularySystemEntryPatchEntry {
  if (submitted === undefined) {
    return existing
  }

  const normalized = normalizeSystemCreatureTypeLanguageAffinitiesPatch(
    rulesetId,
    entryId,
    submitted,
  )

  if (normalized.languageAffinities !== undefined) {
    return { ...existing, languageAffinities: normalized.languageAffinities }
  }

  const { languageAffinities: _removed, ...rest } = existing
  return rest as VocabularySystemEntryPatchEntry
}

export function mergeSystemEntryMonsterRecommendationsPatch(
  rulesetId: SystemRulesetId,
  entryId: string,
  existing: VocabularySystemEntryPatchEntry,
  submitted: MonsterRecommendationsPatch | undefined,
): VocabularySystemEntryPatchEntry {
  if (submitted === undefined) {
    return existing
  }

  const combined: MonsterRecommendationsPatch = {
    ...(existing.monsterRecommendations ?? {}),
    ...submitted,
  }

  const normalized = normalizeSystemCreatureTypeMonsterRecommendationsPatch(
    rulesetId,
    entryId,
    combined,
  )

  if (normalized.monsterRecommendations === undefined) {
    const { monsterRecommendations: _removed, ...rest } = existing
    return rest as VocabularySystemEntryPatchEntry
  }

  return { ...existing, monsterRecommendations: normalized.monsterRecommendations }
}

export function mergeSystemCreatureTypeEntryMetadataPatch(
  rulesetId: SystemRulesetId,
  entryId: string,
  existing: VocabularySystemEntryPatchEntry,
  input: Pick<UpdateVocabularyEntryInput, 'languageAffinities' | 'monsterRecommendations'>,
): VocabularySystemEntryPatchEntry {
  let next = existing
  if (input.languageAffinities !== undefined) {
    next = mergeSystemEntryLanguageAffinitiesPatch(
      rulesetId,
      entryId,
      next,
      input.languageAffinities,
    )
  }

  if (input.monsterRecommendations !== undefined) {
    next = mergeSystemEntryMonsterRecommendationsPatch(
      rulesetId,
      entryId,
      next,
      input.monsterRecommendations,
    )
  }

  return next
}
