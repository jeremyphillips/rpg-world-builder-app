import { useMemo, useState } from 'react'

import {
  indexCharacterBuildCatalog,
  resolutionChoiceSets,
  resolveBuilderStepReadiness,
  resolveProficiencyPickerItems,
  resolveProficiencyStepModel,
} from '@rpg/contracts'

import { withChoiceSetSelections } from '../lib/choice-sets/choice-set-selections'
import { reconcileProficiencyStepReadiness } from '../lib/proficiencies/proficiencies-step.lib'
import { useCharacterPreview } from './use-character-preview'
import type { ProficienciesStepProps } from './use-proficiencies-step.types'

export function useProficienciesStep({
  context,
  draft,
  resolution,
  onDraftChange,
}: ProficienciesStepProps) {
  const [openChoiceSetId, setOpenChoiceSetId] = useState<string | null>(null)
  const preview = useCharacterPreview(resolution)
  const resolvedChoiceSets = resolutionChoiceSets(resolution) ?? []

  const catalogIndex = useMemo(() => indexCharacterBuildCatalog(context.catalog), [context.catalog])

  const model = useMemo(
    () =>
      resolveProficiencyStepModel({
        draft,
        context,
        preview,
        choiceSets: resolvedChoiceSets,
      }),
    [context, draft, preview, resolvedChoiceSets],
  )

  const readiness = useMemo(() => {
    const resolved = resolveBuilderStepReadiness(
      'proficiencies',
      draft,
      context,
      resolvedChoiceSets,
    )
    return reconcileProficiencyStepReadiness(resolved, model)
  }, [context, draft, model, resolvedChoiceSets])

  const activeChoiceSet = useMemo(
    () => resolvedChoiceSets.find((choiceSet) => choiceSet.id === openChoiceSetId),
    [openChoiceSetId, resolvedChoiceSets],
  )

  const pickerItems = useMemo(() => {
    if (!activeChoiceSet) return []
    return resolveProficiencyPickerItems({
      draft,
      context,
      choiceSetId: activeChoiceSet.id,
      proficiencies: preview.proficiencies,
    })
  }, [activeChoiceSet, context, draft, preview.proficiencies])

  const openChoiceSet = (choiceSetId: string) => {
    setOpenChoiceSetId(choiceSetId)
  }

  const closeChoiceSet = () => {
    setOpenChoiceSetId(null)
  }

  const addChoiceSelection = (choiceSetId: string, optionId: string) => {
    const selections = draft.choiceSelections[choiceSetId] ?? []
    if (selections.includes(optionId)) return
    onDraftChange({
      choiceSelections: withChoiceSetSelections(draft, choiceSetId, [...selections, optionId]),
    })
  }

  const removeChoiceSelection = (choiceSetId: string, optionId: string) => {
    const selections = draft.choiceSelections[choiceSetId] ?? []
    onDraftChange({
      choiceSelections: withChoiceSetSelections(
        draft,
        choiceSetId,
        selections.filter((id) => id !== optionId),
      ),
    })
  }

  return {
    model,
    readiness,
    activeChoiceSet,
    pickerItems,
    catalogIndex,
    openChoiceSet,
    closeChoiceSet,
    addChoiceSelection,
    removeChoiceSelection,
    draft,
  }
}
