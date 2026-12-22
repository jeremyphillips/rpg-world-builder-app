import { startTransition, useCallback, useMemo, useRef, useState } from 'react'
import type { FieldValues, UseFormReturn } from 'react-hook-form'
import {
  getSeedCreatureTypeLanguageAffinities,
  getSeedCreatureTypeMonsterRecommendations,
} from '@rpg/catalog/vocabulary'
import {
  getVocabularySetCapability,
  type ContentUsageBlocker,
  type VocabularyOptionSetId,
  type VocabularyOptionWithUsage,
} from '@rpg/contracts'
import { CREATURE_TYPE_SET_ID } from '@rpg/contracts'

import { useSkillProficiencies } from '@/features/content'
import {
  buildActiveLanguageFieldOptions,
  buildActiveSenseFieldOptions,
  buildActiveSizeFieldOptions,
  buildVocabularyEntrySheetDefaultValues,
  CREATURE_TYPE_CREATE_HEADLINE,
  creatureTypeVocabularyEntrySheetFormSchema,
  mapCreatureTypeEntryToSheetValues,
  resolveVocabularyEntrySheetHeadline,
  seedMonsterRecommendationsFromCatalog,
  submitVocabularyEntrySheet,
  useLanguageVocabulary,
  useSenseVocabulary,
  useSizeVocabulary,
  useVocabularyEntryUsage,
  vocabularyEntrySheetFormSchema,
  type CreatureTypeSheetQueryReadiness,
  type VocabularyEntrySheetSubmitResult,
} from '@/features/vocabulary'
import {
  campaignRulesetLookupFailed,
  campaignRulesetLookupPending,
  resolvedCampaignRulesetId,
  useCampaignRulesetLookup,
} from '@/lib/use-campaign-ruleset-lookup'
import { useCampaigns } from '@/features/campaign'

import { buildVocabularyEntrySheetFieldItems } from '../lib/vocabulary/vocabulary-entry-sheet-fields.lib'
import { isCreatureTypeBreathWeaponRecommendationEligible } from '../lib/vocabulary/creature-type-breath-weapon-eligibility.lib'
import { rankSizeOptionsForChips } from '../lib/vocabulary/creature-type-vocabulary-entry-sheet-fields.lib'
import type { CreatureTypeSheetFormCommands } from '../lib/vocabulary/creature-type-sheet-form-commands.lib'
type UseVocabularyEntrySheetOptions = {
  open: boolean
  mode: 'create' | 'edit'
  campaignId: string
  setId: VocabularyOptionSetId
  createHeadline: string
  entry?: VocabularyOptionWithUsage
  isPending: boolean
  onResult: (result: VocabularyEntrySheetSubmitResult) => void | Promise<void>
  onBlocked: (blockers: ContentUsageBlocker[]) => void
}

export function useVocabularyEntrySheet({
  open,
  mode,
  campaignId,
  setId,
  createHeadline,
  entry,
  isPending,
  onResult,
  onBlocked,
}: UseVocabularyEntrySheetOptions) {
  const isEdit = mode === 'edit'
  const isCreatureType = setId === CREATURE_TYPE_SET_ID
  const sheetOpen = open && isCreatureType
  const groupId = `vocabulary-entry-availability-${entry?.id ?? 'create'}`
  const capabilities = getVocabularySetCapability(setId)

  const [sheetCommands, setSheetCommands] = useState<CreatureTypeSheetFormCommands | undefined>()
  const [commandsGeneration, setCommandsGeneration] = useState(0)
  const commandsRegisteredRef = useRef(false)
  const handleSheetCommandsChange = useCallback(
    (commands: CreatureTypeSheetFormCommands | undefined) => {
      startTransition(() => {
        if (!commands) {
          commandsRegisteredRef.current = false
          setSheetCommands(undefined)
          return
        }
        setSheetCommands(commands)
        if (!commandsRegisteredRef.current) {
          commandsRegisteredRef.current = true
          setCommandsGeneration((count) => count + 1)
        }
      })
    },
    [],
  )

  const { data: usage } = useVocabularyEntryUsage(
    campaignId,
    setId,
    entry?.id,
    open && isEdit && capabilities.usageResolution,
  )

  const campaignsQuery = useCampaigns()
  const { lookup: rulesetLookup } = useCampaignRulesetLookup(sheetOpen ? campaignId : undefined)
  const rulesetId = resolvedCampaignRulesetId(rulesetLookup)
  const seedDefaultsLoading = sheetOpen && campaignRulesetLookupPending(campaignId, rulesetLookup)
  const seedDefaultsError = sheetOpen && campaignRulesetLookupFailed(campaignId, rulesetLookup)

  const { vocabulary: languageVocabulary } = useLanguageVocabulary(
    sheetOpen ? campaignId : undefined,
  )
  const languageOptions = buildActiveLanguageFieldOptions(languageVocabulary)

  const sizeQuery = useSizeVocabulary(sheetOpen ? campaignId : undefined)
  const senseQuery = useSenseVocabulary(sheetOpen ? campaignId : undefined)
  const skillsQuery = useSkillProficiencies(sheetOpen ? campaignId : undefined)

  const defaultValues = useMemo(() => {
    if (isCreatureType) {
      return mapCreatureTypeEntryToSheetValues(entry)
    }
    return buildVocabularyEntrySheetDefaultValues(isEdit, entry)
  }, [entry, isCreatureType, isEdit])

  const seedSnapshot = useMemo(() => {
    if (!isCreatureType || !isEdit || !entry || entry.source !== 'system' || !rulesetId) {
      return null
    }
    const languageAffinities = [
      ...(getSeedCreatureTypeLanguageAffinities(rulesetId, entry.id) ?? []),
    ]
    const monsterRecommendations = seedMonsterRecommendationsFromCatalog(
      getSeedCreatureTypeMonsterRecommendations(rulesetId, entry.id),
    )
    return { languageAffinities, monsterRecommendations }
  }, [entry, isCreatureType, isEdit, rulesetId])

  const seedDefaults = useMemo(() => {
    if (!seedSnapshot) return undefined
    return {
      languageAffinities: [...seedSnapshot.languageAffinities],
      monsterRecommendations: { ...seedSnapshot.monsterRecommendations },
    }
  }, [seedSnapshot])

  const sizeOptions = useMemo(() => {
    const selected = entry?.monsterRecommendations?.sizeIds ?? []
    return rankSizeOptionsForChips(buildActiveSizeFieldOptions(sizeQuery.vocabulary, selected))
  }, [entry?.monsterRecommendations?.sizeIds, sizeQuery.vocabulary])

  const senseOptions = useMemo(
    () => buildActiveSenseFieldOptions(senseQuery.vocabulary),
    [senseQuery.vocabulary],
  )

  const skillOptions = useMemo(() => {
    const skills = skillsQuery.data ?? []
    return skills.map((skill) => ({
      value: skill.slug,
      label: skill.name,
      description: skill.description,
    }))
  }, [skillsQuery.data])

  const creatureTypeQueryReadiness = useMemo((): CreatureTypeSheetQueryReadiness | undefined => {
    if (!isCreatureType) return undefined
    return {
      sizeLoading: sizeQuery.isPending,
      sizeError: sizeQuery.isError,
      senseLoading: senseQuery.isPending,
      senseError: senseQuery.isError,
      skillLoading: skillsQuery.isPending,
      skillError: skillsQuery.isError,
    }
  }, [
    isCreatureType,
    senseQuery.isError,
    senseQuery.isPending,
    sizeQuery.isError,
    sizeQuery.isPending,
    skillsQuery.isError,
    skillsQuery.isPending,
  ])

  const creatureTypeCtx = useMemo(() => {
    if (!isCreatureType) return undefined
    return {
      languageOptions,
      sizeOptions,
      senseOptions,
      skillOptions,
      senseLoading: senseQuery.isPending,
      senseError: senseQuery.isError,
      skillLoading: skillsQuery.isPending,
      skillError: skillsQuery.isError,
      sizeLoading: sizeQuery.isPending,
      sizeError: sizeQuery.isError,
      breathWeaponEligible: isCreatureTypeBreathWeaponRecommendationEligible(),
      isSystemEntry: isEdit && entry?.source === 'system',
      seedDefaultsAvailable: Boolean(rulesetId) && !seedDefaultsError,
      seedDefaultsLoading,
      seedDefaultsError,
      commands: sheetCommands,
      commandsGeneration,
      seedSnapshot,
      retrySeedDefaults: () => void campaignsQuery.refetch(),
      retrySizes: () => void sizeQuery.refetch(),
      retrySenses: () => void senseQuery.refetch(),
      retrySkills: () => void skillsQuery.refetch(),
    }
  }, [
    commandsGeneration,
    entry?.source,
    sheetCommands,
    isCreatureType,
    isEdit,
    languageOptions,
    rulesetId,
    seedDefaultsError,
    seedDefaultsLoading,
    senseOptions,
    senseQuery.isError,
    senseQuery.isPending,
    senseQuery.refetch,
    seedSnapshot,
    sizeOptions,
    sizeQuery.isError,
    sizeQuery.isPending,
    sizeQuery.refetch,
    skillOptions,
    skillsQuery.isError,
    skillsQuery.isPending,
    skillsQuery.refetch,
    campaignsQuery.refetch,
  ])

  const fields = useMemo(
    () =>
      buildVocabularyEntrySheetFieldItems({
        setId,
        campaignId,
        groupId,
        isEdit,
        isPending,
        entry,
        usageResolution: capabilities.usageResolution,
        references: usage?.references ?? [],
        creatureType: creatureTypeCtx,
      }),
    [
      campaignId,
      capabilities.usageResolution,
      creatureTypeCtx,
      entry,
      groupId,
      isEdit,
      isPending,
      setId,
      usage?.references,
    ],
  )

  const handleSubmit = useCallback(
    (values: typeof defaultValues, form?: UseFormReturn<typeof defaultValues>) =>
      submitVocabularyEntrySheet({
        values,
        isEdit,
        entry,
        campaignId,
        setId,
        fields,
        form: form as unknown as UseFormReturn<FieldValues>,
        creatureTypeQueryReadiness,
        onResult,
        onBlocked,
      }),
    [campaignId, creatureTypeQueryReadiness, entry, fields, isEdit, onBlocked, onResult, setId],
  )

  const headline = resolveVocabularyEntrySheetHeadline(
    isEdit,
    isCreatureType ? CREATURE_TYPE_CREATE_HEADLINE : createHeadline,
    entry,
  )

  return {
    isEdit,
    isCreatureType,
    headline,
    formKey: isEdit && entry ? `edit-${entry.id}` : 'create',
    schema: isCreatureType
      ? creatureTypeVocabularyEntrySheetFormSchema
      : vocabularyEntrySheetFormSchema,
    fields,
    defaultValues,
    seedDefaults,
    onSheetCommandsChange: handleSheetCommandsChange,
    handleSubmit,
  }
}
