import { characterBuilderStepReadinessMessages } from '../../messages/character-builder-messages'
import type { ChoiceSet } from '../../choice-set'
import type { CharacterBuildContext } from '../../context'
import { indexCharacterBuildCatalog } from '../../context'
import type { CharacterBuilderDraft } from '../../draft/draft'
import type { BuilderStepReadinessState } from '../../readiness/step-readiness'
import { areChoiceSetsBlocking, resolveChoiceSetStatuses } from '../../resolution/choice-set-status'
import {
  choiceSetsForStep,
  formatStepReadinessMessage,
} from '../../readiness/step-readiness-helpers'
import { collectActiveCharacterGrants } from '../grants/collect-active-character-grants'
import { isFeatGrantOccurrenceComplete } from './resolve-feat-pick-configuration-complete'

export function resolveFeatsStepReadiness(
  draft: CharacterBuilderDraft,
  context: CharacterBuildContext,
  resolvedChoiceSets: readonly ChoiceSet[],
): BuilderStepReadinessState {
  const catalogIndex = indexCharacterBuildCatalog(context.catalog)
  const characterClass = draft.class.classId
    ? catalogIndex.classes.get(draft.class.classId)
    : undefined
  const cohort = collectActiveCharacterGrants({
    draft,
    catalogIndex,
    characterClass,
    buildContext: context,
  })
  const featOccurrences = cohort.filter(
    (row) => row.grant.kind === 'featChoice' || row.grant.kind === 'exclusiveGrantChoice',
  )

  const stepChoiceSets = choiceSetsForStep('feats', resolvedChoiceSets)
  const statuses = resolveChoiceSetStatuses(stepChoiceSets, draft.choiceSelections)
  const choicesBlocking = areChoiceSetsBlocking(stepChoiceSets, statuses)

  const configurationComplete =
    featOccurrences.length === 0 ||
    featOccurrences.every((occurrence) =>
      isFeatGrantOccurrenceComplete(draft, catalogIndex, occurrence),
    )

  if (stepChoiceSets.length === 0 && featOccurrences.length === 0) {
    return { readiness: 'readyEmpty' }
  }

  if (!choicesBlocking && configurationComplete) {
    return {
      readiness: 'complete',
      message: formatStepReadinessMessage(
        characterBuilderStepReadinessMessages.featsReviewComplete,
      ),
    }
  }

  return {
    readiness: 'readyWithChoices',
    message: formatStepReadinessMessage(characterBuilderStepReadinessMessages.featsChooseRemaining),
  }
}
