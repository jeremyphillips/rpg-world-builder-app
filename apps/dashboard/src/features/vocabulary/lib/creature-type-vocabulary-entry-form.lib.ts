import {
  alignmentSchema,
  creatureSizeSchema,
  monsterActionFamilyRecommendationSchema,
  vocabularyStringSetsEqual,
  type MonsterActionFamilyRecommendation,
  type MonsterRecommendationsPatch,
  type UpdateVocabularyEntryInput,
  type VocabularyOptionWithUsage,
} from '@rpg/contracts'
import { z } from 'zod'

import { buildFormSaveLifecyclePathDivergenceReport } from '@/features/content/lib/forms/save-diagnostics/form-save-lifecycle-divergence.lib'
import type { FormItem } from '@rpg/ui/form'
import { areFormValuesEqual } from '@rpg/ui/form'

import {
  vocabularyAvailableFromStatus,
  vocabularyStatusFromAvailable,
  type VocabularyEntryFormValues,
  type VocabularyEntryStatus,
} from './vocabulary-entry-form-fields'

export const CREATURE_TYPE_BREATH_WEAPON_RECOMMENDATION: MonsterActionFamilyRecommendation = {
  definitionId: 'save',
  familyId: 'breath-weapon',
}

export const creatureTypeMonsterRecommendationsFormSchema = z
  .object({
    alignments: z.array(alignmentSchema).default([]),
    sizeIds: z.array(creatureSizeSchema).default([]),
    senseIds: z.array(z.string()).default([]),
    skillRefs: z.array(z.string()).default([]),
    breathWeaponRecommended: z.boolean().default(false),
  })
  .strict()

export type CreatureTypeMonsterRecommendationsFormValues = z.infer<
  typeof creatureTypeMonsterRecommendationsFormSchema
>

export const creatureTypeVocabularyEntrySheetFormSchema = z
  .object({
    label: z.string().min(1),
    description: z.string().optional(),
    available: z.boolean().default(true),
    languageAffinities: z.array(z.string()).default([]),
    monsterRecommendations: creatureTypeMonsterRecommendationsFormSchema,
  })
  .strict()

export type CreatureTypeVocabularyEntrySheetFormValues = z.infer<
  typeof creatureTypeVocabularyEntrySheetFormSchema
>

export const CREATURE_TYPE_CREATE_HEADLINE = 'New creature type'

export const CREATURE_TYPE_CONCURRENT_SAVE_MESSAGE =
  'Someone else changed these game terms. Reopen the form to review the latest changes before saving.'

function actionFamiliesFromBreathCheckbox(
  recommended: boolean,
): MonsterActionFamilyRecommendation[] {
  return recommended ? [CREATURE_TYPE_BREATH_WEAPON_RECOMMENDATION] : []
}

function breathCheckboxFromActionFamilies(
  families: readonly MonsterActionFamilyRecommendation[] | undefined,
): boolean {
  return (
    families?.some(
      (entry) =>
        entry.definitionId === CREATURE_TYPE_BREATH_WEAPON_RECOMMENDATION.definitionId &&
        entry.familyId === CREATURE_TYPE_BREATH_WEAPON_RECOMMENDATION.familyId,
    ) ?? false
  )
}

export function mapCreatureTypeEntryToSheetValues(
  entry?: VocabularyOptionWithUsage,
): CreatureTypeVocabularyEntrySheetFormValues {
  if (!entry) {
    return {
      label: '',
      description: '',
      available: true,
      languageAffinities: [],
      monsterRecommendations: {
        alignments: [],
        sizeIds: [],
        senseIds: [],
        skillRefs: [],
        breathWeaponRecommended: false,
      },
    }
  }

  const recommendations = entry.monsterRecommendations
  return {
    label: entry.label,
    description: entry.description ?? '',
    available: vocabularyAvailableFromStatus(entry.status),
    languageAffinities: entry.languageAffinities ?? [],
    monsterRecommendations: {
      alignments: recommendations?.alignments ?? [],
      sizeIds: recommendations?.sizeIds ?? [],
      senseIds: recommendations?.senseIds ?? [],
      skillRefs: recommendations?.skillRefs ?? [],
      breathWeaponRecommended: breathCheckboxFromActionFamilies(recommendations?.actionFamilies),
    },
  }
}

function monsterRecommendationsPatchFromForm(
  recommendations: CreatureTypeMonsterRecommendationsFormValues,
): MonsterRecommendationsPatch {
  return {
    alignments: recommendations.alignments,
    sizeIds: recommendations.sizeIds,
    senseIds: recommendations.senseIds,
    skillRefs: recommendations.skillRefs,
    actionFamilies: actionFamiliesFromBreathCheckbox(recommendations.breathWeaponRecommended),
  }
}

function formValuesToEntryPayload(
  values: CreatureTypeVocabularyEntrySheetFormValues,
  status: VocabularyEntryStatus,
): VocabularyEntryFormValues {
  const recommendations = monsterRecommendationsPatchFromForm(values.monsterRecommendations)
  return {
    label: values.label,
    description: values.description ?? '',
    status,
    languageAffinities: values.languageAffinities,
    monsterRecommendations: recommendations,
  }
}

export function buildCreatureTypeVocabularyCreatePayload(
  values: CreatureTypeVocabularyEntrySheetFormValues,
): VocabularyEntryFormValues {
  const status = vocabularyStatusFromAvailable(values.available)
  return formValuesToEntryPayload(values, status)
}

function patchMonsterRecommendationsFromDivergence(input: {
  baseline: CreatureTypeVocabularyEntrySheetFormValues
  values: CreatureTypeVocabularyEntrySheetFormValues
}): MonsterRecommendationsPatch | undefined {
  const base = input.baseline.monsterRecommendations
  const current = input.values.monsterRecommendations
  const patch: MonsterRecommendationsPatch = {}

  if (!vocabularyStringSetsEqual(base.alignments, current.alignments)) {
    patch.alignments = current.alignments
  }
  if (!vocabularyStringSetsEqual(base.sizeIds, current.sizeIds)) {
    patch.sizeIds = current.sizeIds
  }
  if (!vocabularyStringSetsEqual(base.senseIds, current.senseIds)) {
    patch.senseIds = current.senseIds
  }
  if (!vocabularyStringSetsEqual(base.skillRefs, current.skillRefs)) {
    patch.skillRefs = current.skillRefs
  }
  const baseFamilies = actionFamiliesFromBreathCheckbox(base.breathWeaponRecommended)
  const currentFamilies = actionFamiliesFromBreathCheckbox(current.breathWeaponRecommended)
  const baseKeys = baseFamilies.map((entry) => `${entry.definitionId}:${entry.familyId}`).sort()
  const currentKeys = currentFamilies
    .map((entry) => `${entry.definitionId}:${entry.familyId}`)
    .sort()
  if (!areFormValuesEqual(baseKeys, currentKeys)) {
    patch.actionFamilies = currentFamilies
  }

  return Object.keys(patch).length > 0 ? patch : undefined
}

export function buildCreatureTypeVocabularyEditPatch(input: {
  baseline: CreatureTypeVocabularyEntrySheetFormValues
  values: CreatureTypeVocabularyEntrySheetFormValues
  items?: readonly FormItem[]
}): UpdateVocabularyEntryInput | null {
  const divergences = buildFormSaveLifecyclePathDivergenceReport({
    baseline: input.baseline,
    settledLive: input.values,
    items: input.items,
  })

  if (divergences.length === 0) {
    return null
  }

  const patch: UpdateVocabularyEntryInput = {}
  const { values, baseline } = input

  if (values.label !== baseline.label) {
    patch.label = values.label
  }
  const nextDescription = values.description ?? ''
  const baseDescription = baseline.description ?? ''
  if (nextDescription !== baseDescription) {
    patch.description = nextDescription
  }
  const nextStatus = vocabularyStatusFromAvailable(values.available)
  const baseStatus = vocabularyStatusFromAvailable(baseline.available)
  if (nextStatus !== baseStatus) {
    patch.status = nextStatus
  }
  if (!vocabularyStringSetsEqual(baseline.languageAffinities, values.languageAffinities)) {
    patch.languageAffinities = values.languageAffinities
  }

  const recommendationPatch = patchMonsterRecommendationsFromDivergence({ baseline, values })
  if (recommendationPatch) {
    patch.monsterRecommendations = recommendationPatch
  }

  return Object.keys(patch).length > 0 ? patch : null
}

export function buildCreatureTypeSeedDefaultsForEntry(input: {
  rulesetId: string
  entryId: string
  getLanguageAffinities: (rulesetId: string, id: string) => readonly string[] | undefined
  getMonsterRecommendations: (
    rulesetId: string,
    id: string,
  ) => CreatureTypeMonsterRecommendationsFormValues | undefined
}): {
  languageAffinities: string[]
  monsterRecommendations: CreatureTypeMonsterRecommendationsFormValues
} {
  const languageAffinities = [
    ...(input.getLanguageAffinities(input.rulesetId, input.entryId) ?? []),
  ]
  const seed = input.getMonsterRecommendations(input.rulesetId, input.entryId)
  return {
    languageAffinities,
    monsterRecommendations: seed ?? {
      alignments: [],
      sizeIds: [],
      senseIds: [],
      skillRefs: [],
      breathWeaponRecommended: false,
    },
  }
}

export function seedMonsterRecommendationsFromCatalog(
  seed: MonsterRecommendationsPatch | undefined,
): CreatureTypeMonsterRecommendationsFormValues {
  return {
    alignments: seed?.alignments ?? [],
    sizeIds: seed?.sizeIds ?? [],
    senseIds: seed?.senseIds ?? [],
    skillRefs: seed?.skillRefs ?? [],
    breathWeaponRecommended: breathCheckboxFromActionFamilies(seed?.actionFamilies),
  }
}
