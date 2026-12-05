import {
  applyBuilderFieldPatch,
  applyBuilderGraphChange,
  applyEquipmentStepAction,
  confirmBuilderGraphProposal,
  resolutionChoiceSets,
  resolveChoiceSetStatuses,
  type BuilderGraphChange,
  type BuilderGraphProposal,
  type CharacterBuildCatalogIndex,
  type CharacterBuildContext,
  type CharacterBuilderDraft,
  type CharacterBuildResolution,
  type EquipmentAcquisitionBuilderContext,
  type EquipmentBudgetSummary,
  type EquipmentStepActionResult,
} from '@rpg/contracts'

import {
  appendTouchedStepId,
  resolveCurrentStepId,
} from '../lib/builder/character-builder-navigation'
import { patchTouchesDraftContent } from '../lib/draft/character-builder-draft-touch.lib'
import { mergeCharacterBuilderDraft } from '../lib/draft/merge-character-builder-draft'
import { withChoiceSetSelections } from '../lib/choice-sets/choice-set-selections'

export const BUILDER_SESSION_STALE_EQUIPMENT_RESULT = {
  status: 'invalid',
  issues: [{ code: 'package_conversion_invalid' }],
} as const satisfies EquipmentStepActionResult

export type BuilderSessionGraphResult =
  | { kind: 'unchanged' }
  | { kind: 'committed'; draft: CharacterBuilderDraft }
  | { kind: 'proposal'; proposal: BuilderGraphProposal }

export function applyBuilderSessionFieldPatch(
  draft: CharacterBuilderDraft,
  patch: Partial<CharacterBuilderDraft>,
  touchCurrentStep: boolean,
): CharacterBuilderDraft {
  const shouldTouch = touchCurrentStep && patchTouchesDraftContent(patch)
  let nextDraft = applyBuilderFieldPatch(draft, patch)
  if (shouldTouch) {
    const stepId = resolveCurrentStepId(draft.currentStepId)
    nextDraft = {
      ...nextDraft,
      touchedStepIds: appendTouchedStepId(nextDraft.touchedStepIds, stepId),
    }
  }
  return nextDraft
}

export function applyBuilderSessionGraphChange(
  draft: CharacterBuilderDraft,
  context: CharacterBuildContext,
  change: BuilderGraphChange,
  touchCurrentStep = true,
): BuilderSessionGraphResult {
  const result = applyBuilderGraphChange(draft, context, change)
  if (result.status === 'resolution_unavailable' || result.status === 'reconciliation_failed') {
    return { kind: 'unchanged' }
  }
  if (result.status === 'proposal') {
    return { kind: 'proposal', proposal: result.proposal }
  }
  if (result.status === 'committed' && result.draft === draft) {
    return { kind: 'unchanged' }
  }
  const nextDraft = touchCurrentStep
    ? {
        ...result.draft,
        touchedStepIds: appendTouchedStepId(
          result.draft.touchedStepIds,
          resolveCurrentStepId(draft.currentStepId),
        ),
      }
    : result.draft
  return { kind: 'committed', draft: nextDraft }
}

export function confirmBuilderSessionGraphProposal(
  proposal: BuilderGraphProposal,
  draft: CharacterBuilderDraft,
  context: CharacterBuildContext,
): BuilderSessionGraphResult {
  const confirmed = confirmBuilderGraphProposal(proposal, draft, context)
  if (confirmed.status === 'discarded') {
    return { kind: 'unchanged' }
  }
  return {
    kind: 'committed',
    draft: {
      ...confirmed.draft,
      touchedStepIds: appendTouchedStepId(
        confirmed.draft.touchedStepIds,
        resolveCurrentStepId(draft.currentStepId),
      ),
    },
  }
}

export function applyBuilderSessionChoiceSelection(
  draft: CharacterBuilderDraft,
  resolution: CharacterBuildResolution,
  choiceSetId: string,
  selection: readonly string[],
): CharacterBuilderDraft | null {
  if (resolution.choices.status !== 'ready') {
    return null
  }
  const choiceSet = resolution.choices.choiceSets.find((entry) => entry.id === choiceSetId)
  if (!choiceSet) {
    return null
  }
  const statuses = resolveChoiceSetStatuses(resolution.choices.choiceSets, draft.choiceSelections)
  const status = statuses.find((entry) => entry.choiceSetId === choiceSetId)
  if (!status) {
    return null
  }
  const eligibleSet = new Set(status.eligibleIds)
  const deduped: string[] = []
  const seen = new Set<string>()
  for (const optionId of selection) {
    if (!eligibleSet.has(optionId) || seen.has(optionId)) {
      continue
    }
    seen.add(optionId)
    deduped.push(optionId)
  }
  if (deduped.length > choiceSet.max) {
    return null
  }
  const current = draft.choiceSelections[choiceSetId] ?? []
  if (
    current.length === deduped.length &&
    current.every((value, index) => value === deduped[index])
  ) {
    return null
  }
  return {
    ...draft,
    choiceSelections: withChoiceSetSelections(draft, choiceSetId, deduped),
    touchedStepIds: appendTouchedStepId(
      draft.touchedStepIds,
      resolveCurrentStepId(draft.currentStepId),
    ),
  }
}

export function applyBuilderSessionEquipmentPatch(
  draft: CharacterBuilderDraft,
  patch: Partial<CharacterBuilderDraft>,
  touchCurrentStep = true,
): CharacterBuilderDraft {
  const merged = mergeCharacterBuilderDraft(draft, patch)
  if (!touchCurrentStep) {
    return merged
  }
  return {
    ...merged,
    touchedStepIds: appendTouchedStepId(
      merged.touchedStepIds,
      resolveCurrentStepId(draft.currentStepId),
    ),
  }
}

export function applyBuilderSessionEquipmentAction(args: {
  draft: CharacterBuilderDraft
  catalogIndex: CharacterBuildCatalogIndex
  context: CharacterBuildContext
  acquisitionContext?: EquipmentAcquisitionBuilderContext
  budget?: EquipmentBudgetSummary
  action: Parameters<typeof applyEquipmentStepAction>[0]['action']
}): { kind: 'unchanged' } | { kind: 'patch'; patch: Partial<CharacterBuilderDraft> } {
  const result = applyEquipmentStepAction({
    draft: args.draft,
    catalogIndex: args.catalogIndex,
    budget: args.budget,
    acquisitionContext: args.acquisitionContext,
    startingWealth: args.context.characterCreationRules.startingWealth,
    action: args.action,
  })
  if (result.status === 'applied') {
    return { kind: 'patch', patch: result.patch }
  }
  return { kind: 'unchanged' }
}

export function builderSessionResolutionChoiceSets(resolution: CharacterBuildResolution) {
  return resolutionChoiceSets(resolution) ?? []
}
