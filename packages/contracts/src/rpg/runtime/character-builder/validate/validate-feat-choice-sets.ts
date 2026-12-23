import { characterBuilderValidationMessages } from '../messages/character-builder-messages'
import type { ChoiceSet } from '../choice-set'
import { indexCharacterBuildCatalog, type CharacterBuildContext } from '../context'
import type { CharacterBuilderDraft } from '../draft/draft'
import { resolveChoiceSetStatus } from '../resolution/choice-set-status'
import { collectActiveCharacterGrants } from '../resolvers/grants/collect-active-character-grants'
import {
  isExclusiveBranchDecisionComplete,
  isFeatGrantOccurrenceComplete,
} from '../resolvers/feats/resolve-feat-pick-configuration-complete'
import { getChoiceSetStepId } from '../steps'
import { validationIssue } from './issue'
import type { CharacterBuildValidationIssue } from './types'

export function validateFeatChoiceSets(
  draft: CharacterBuilderDraft,
  context: CharacterBuildContext,
  choiceSets: readonly ChoiceSet[],
): CharacterBuildValidationIssue[] {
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

  const issues: CharacterBuildValidationIssue[] = []
  const featChoiceSets = choiceSets.filter((choiceSet) => getChoiceSetStepId(choiceSet) === 'feats')

  for (const choiceSet of featChoiceSets) {
    const selections = draft.choiceSelections[choiceSet.id] ?? []
    const status = resolveChoiceSetStatus(choiceSet, selections)

    if (choiceSet.required && status.blocking && choiceSet.completion !== 'optional') {
      issues.push(
        validationIssue(
          'choice_set_unsatisfied',
          characterBuilderValidationMessages.choiceSetUnsatisfied({
            label: choiceSet.label,
            min: choiceSet.min,
          }),
          { stepId: 'feats', choiceSetId: choiceSet.id },
        ),
      )
    }

    if (selections.length > choiceSet.max) {
      issues.push(
        validationIssue(
          'choice_set_too_many',
          characterBuilderValidationMessages.choiceSetTooMany({
            label: choiceSet.label,
            max: choiceSet.max,
          }),
          { stepId: 'feats', choiceSetId: choiceSet.id },
        ),
      )
    }
  }

  for (const occurrence of cohort) {
    if (
      occurrence.grant.kind !== 'featChoice' &&
      occurrence.grant.kind !== 'exclusiveGrantChoice'
    ) {
      continue
    }
    if (isFeatGrantOccurrenceComplete(draft, catalogIndex, occurrence)) continue

    const message =
      occurrence.grant.kind === 'exclusiveGrantChoice' &&
      !isExclusiveBranchDecisionComplete(draft, occurrence)
        ? characterBuilderValidationMessages.featDecisionIncomplete()
        : characterBuilderValidationMessages.featConfigurationIncomplete()

    const code =
      occurrence.grant.kind === 'exclusiveGrantChoice' &&
      !isExclusiveBranchDecisionComplete(draft, occurrence)
        ? 'feat_decision_incomplete'
        : 'feat_configuration_incomplete'

    issues.push(validationIssue(code, message, { stepId: 'feats' }))
  }

  return issues
}
