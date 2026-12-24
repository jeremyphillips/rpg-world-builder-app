import { useCallback, useMemo, useRef, useState } from 'react'

import {
  ABILITY_SCORE_IMPROVEMENT_FEAT_ID,
  collectActiveCharacterGrants,
  indexCharacterBuildCatalog,
  resolutionChoiceSets,
  resolveBuilderStepReadiness,
  resolveFeatPickerItems,
  resolveFeatPickerPoolHasIneligible,
  resolveFeatsStepModel,
  sortFeatGrantOccurrences,
  resolveFeatContentId,
  type BuilderGraphChange,
  type FeatChoiceGrant,
  type FeatPickConfiguration,
} from '@rpg/contracts'

import type { BuilderStepSessionMutations } from '../session/builder-step-session-mutations.types'
import type {
  FeatInlineEditorContinueActions,
  FeatPickerIntent,
  UseFeatsStepProps,
} from './use-feats-step.types'

type BuilderSessionGraphResult = ReturnType<BuilderStepSessionMutations['applyGraphChange']>

export type FeatInlineEditorContinueResult = 'none' | 'applied' | 'invalid' | 'blocked'

export type FeatsInlineEditorState =
  | {
      kind: 'asi'
      occurrenceKey: string
    }
  | {
      kind: 'configuration'
      occurrenceKey: string
      featId: string
    }

export type FeatsPickerPendingAcquisition = {
  occurrenceKey: string
  featId: string
}

export function useFeatsStep({ resolution, applyGraphChange }: UseFeatsStepProps) {
  const { draft, context } = resolution
  const [pickerIntent, setPickerIntent] = useState<FeatPickerIntent | null>(null)
  const [inlineEditor, setInlineEditor] = useState<FeatsInlineEditorState | null>(null)
  const [pickerPendingAcquisition, setPickerPendingAcquisition] =
    useState<FeatsPickerPendingAcquisition | null>(null)
  const inlineContinueActionsRef = useRef<FeatInlineEditorContinueActions | null>(null)

  const resolvedChoiceSets = resolutionChoiceSets(resolution) ?? []
  const catalogIndex = useMemo(() => indexCharacterBuildCatalog(context.catalog), [context.catalog])

  const model = useMemo(
    () =>
      resolveFeatsStepModel({
        draft,
        context,
        choiceSets: resolvedChoiceSets,
      }),
    [context, draft, resolvedChoiceSets],
  )

  const readiness = useMemo(
    () => resolveBuilderStepReadiness('feats', draft, context, resolvedChoiceSets),
    [context, draft, resolvedChoiceSets],
  )

  const featOccurrences = useMemo(() => {
    const characterClass = draft.class.classId
      ? catalogIndex.classes.get(draft.class.classId)
      : undefined
    const cohort = collectActiveCharacterGrants({
      draft,
      catalogIndex,
      characterClass,
      buildContext: context,
    })
    return sortFeatGrantOccurrences(
      cohort.filter(
        (row) => row.grant.kind === 'featChoice' || row.grant.kind === 'exclusiveGrantChoice',
      ),
      catalogIndex,
    )
  }, [catalogIndex, context, draft])

  const activeOccurrence = useMemo(() => {
    if (!pickerIntent) return undefined
    return featOccurrences.find((row) => row.key === pickerIntent.occurrenceKey)
  }, [featOccurrences, pickerIntent])

  const activeChoiceSet = useMemo(() => {
    if (!activeOccurrence || !pickerIntent) return undefined
    const row = model.groups
      .flatMap((group) => group.rows)
      .find((entry) => entry.occurrenceKey === pickerIntent.occurrenceKey)
    if (!row?.choiceSetId) return undefined
    return resolvedChoiceSets.find((choiceSet) => choiceSet.id === row.choiceSetId)
  }, [activeOccurrence, model.groups, pickerIntent, resolvedChoiceSets])

  const pickerItems = useMemo(() => {
    if (!activeOccurrence || !activeChoiceSet || activeOccurrence.grant.kind !== 'featChoice') {
      return []
    }
    const selectedIds = draft.choiceSelections[activeChoiceSet.id] ?? []
    return resolveFeatPickerItems({
      draft,
      context,
      catalogIndex,
      occurrence: activeOccurrence,
      grant: activeOccurrence.grant as FeatChoiceGrant,
      orderedFeatOccurrences: featOccurrences,
      choiceSet: activeChoiceSet,
      selectedIds,
      excludeCurrentOccurrenceFromCapacity: pickerIntent?.mode === 'change',
    })
  }, [
    activeChoiceSet,
    activeOccurrence,
    catalogIndex,
    context,
    draft,
    featOccurrences,
    pickerIntent?.mode,
  ])

  const pickerShowsEligibleAll = useMemo(
    () => resolveFeatPickerPoolHasIneligible(pickerItems),
    [pickerItems],
  )

  const commitGraphChange = useCallback(
    (change: BuilderGraphChange): BuilderSessionGraphResult => applyGraphChange(change),
    [applyGraphChange],
  )

  const closePicker = useCallback(() => {
    setPickerIntent(null)
    setPickerPendingAcquisition(null)
  }, [])

  const cancelPickerPendingAcquisition = useCallback(() => {
    setPickerPendingAcquisition(null)
  }, [])

  const openPicker = useCallback((intent: FeatPickerIntent) => {
    setInlineEditor(null)
    setPickerIntent(intent)
    setPickerPendingAcquisition(null)
  }, [])

  const selectFeat = useCallback(
    (occurrenceKey: string, featId: string | undefined) => {
      commitGraphChange({ type: 'setFeatSelection', occurrenceKey, featId })
      closePicker()
      setInlineEditor(null)
    },
    [closePicker, commitGraphChange],
  )

  const applyFeatConfiguration = useCallback(
    (occurrenceKey: string, configuration: FeatPickConfiguration) => {
      commitGraphChange({
        type: 'setFeatConfiguration',
        occurrenceKey,
        configuration,
      })
      setInlineEditor(null)
    },
    [commitGraphChange],
  )

  const applyAsiSelection = useCallback(
    (
      occurrenceKey: string,
      configuration: Extract<FeatPickConfiguration, { kind: 'abilityScoreImprovement' }>,
    ) => {
      const asiId = resolveFeatContentId(ABILITY_SCORE_IMPROVEMENT_FEAT_ID, catalogIndex)
      if (!asiId) return
      commitGraphChange({ type: 'setFeatSelection', occurrenceKey, featId: asiId })
      commitGraphChange({ type: 'setFeatConfiguration', occurrenceKey, configuration })
      setInlineEditor(null)
    },
    [catalogIndex, commitGraphChange],
  )

  const openAsiEditor = useCallback((occurrenceKey: string) => {
    setPickerIntent(null)
    setPickerPendingAcquisition(null)
    setInlineEditor({ kind: 'asi', occurrenceKey })
  }, [])

  const openConfigurationEditor = useCallback((occurrenceKey: string, featId: string) => {
    setPickerIntent(null)
    setPickerPendingAcquisition(null)
    setInlineEditor({ kind: 'configuration', occurrenceKey, featId })
  }, [])

  const cancelInlineEditor = useCallback(() => {
    setInlineEditor(null)
  }, [])

  const requestPickerAcquire = useCallback(
    (occurrenceKey: string, featId: string) => {
      const feat = catalogIndex.featsById.get(resolveFeatContentId(featId, catalogIndex) ?? featId)
      const needsConfiguration =
        feat?.creation?.kind === 'magicInitiate' ||
        feat?.creation?.kind === 'grappler' ||
        feat?.creation?.kind === 'epicBoon'

      if (needsConfiguration && feat) {
        setPickerPendingAcquisition({ occurrenceKey, featId: feat.id })
        return
      }

      selectFeat(occurrenceKey, featId)
    },
    [catalogIndex, selectFeat],
  )

  const applyPickerPendingConfiguration = useCallback(
    (configuration: FeatPickConfiguration) => {
      if (!pickerPendingAcquisition) return
      const { occurrenceKey, featId } = pickerPendingAcquisition
      commitGraphChange({ type: 'setFeatSelection', occurrenceKey, featId })
      commitGraphChange({ type: 'setFeatConfiguration', occurrenceKey, configuration })
      closePicker()
    },
    [closePicker, commitGraphChange, pickerPendingAcquisition],
  )

  const selectExclusiveBranch = useCallback(
    (occurrenceKey: string, optionId: string) => {
      commitGraphChange({
        type: 'setFeatConfiguration',
        occurrenceKey,
        configuration: { kind: 'exclusiveBranch', optionId },
      })
    },
    [commitGraphChange],
  )

  const removeFeat = useCallback(
    (occurrenceKey: string) => {
      commitGraphChange({ type: 'setFeatSelection', occurrenceKey, featId: undefined })
      setInlineEditor(null)
    },
    [commitGraphChange],
  )

  const bindInlineContinueActions = useCallback(
    (actions: FeatInlineEditorContinueActions | null) => {
      inlineContinueActionsRef.current = actions
    },
    [],
  )

  const submitInlineEditorForContinue = useCallback((): FeatInlineEditorContinueResult => {
    if (pickerIntent || pickerPendingAcquisition) return 'blocked'
    if (!inlineEditor) return 'none'
    const actions = inlineContinueActionsRef.current
    if (!actions) return 'invalid'
    if (actions.tryApply()) return 'applied'
    actions.focusInvalid?.()
    return 'invalid'
  }, [closePicker, inlineEditor, pickerIntent, pickerPendingAcquisition])

  return {
    model,
    readiness,
    pickerIntent,
    activeChoiceSet,
    pickerItems,
    pickerShowsEligibleAll,
    pickerPendingAcquisition,
    inlineEditor,
    catalogIndex,
    draft,
    openPicker,
    closePicker,
    selectFeat,
    requestPickerAcquire,
    applyPickerPendingConfiguration,
    selectExclusiveBranch,
    removeFeat,
    openAsiEditor,
    openConfigurationEditor,
    applyFeatConfiguration,
    applyAsiSelection,
    cancelInlineEditor,
    cancelPickerPendingAcquisition,
    bindInlineContinueActions,
    submitInlineEditorForContinue,
  }
}
