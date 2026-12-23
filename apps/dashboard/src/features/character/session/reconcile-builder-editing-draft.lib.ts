import {
  applyBuilderFieldPatch,
  applyBuilderGraphChange,
  resolveCharacterLevelConstraints,
  resolveEffectiveBuilderSteps,
  resolveSurvivingBuilderStepId,
  type BuilderGraphProposal,
  type CharacterBuildContext,
  type CharacterBuilderDraft,
} from '@rpg/contracts'

import { resolveFullBuilderDefaultLevel } from '../lib/builder/builder-default-level.lib'
import { isNonEmptyCharacterBuilderDraft } from '../lib/draft/is-non-empty-character-builder-draft'
import { resolveCurrentStepId } from '../lib/builder/character-builder-navigation'

export type ReconcileBuilderEditingDraftResult =
  | { kind: 'unchanged' }
  | { kind: 'committed'; draft: CharacterBuilderDraft }
  | { kind: 'proposal'; proposal: BuilderGraphProposal }

function reconcileBuilderStepId(
  draft: CharacterBuilderDraft,
  context: CharacterBuildContext,
): CharacterBuilderDraft | null {
  const effectiveSteps = resolveEffectiveBuilderSteps(context, draft)
  const requestedStepId = resolveCurrentStepId(draft.currentStepId)
  if (effectiveSteps.some(({ id }) => id === requestedStepId)) {
    return null
  }
  const fallbackStepId = resolveSurvivingBuilderStepId(requestedStepId, effectiveSteps)
  if (!fallbackStepId || fallbackStepId === draft.currentStepId) {
    return null
  }
  return applyBuilderFieldPatch(draft, { currentStepId: fallbackStepId })
}

function applyLevelGraphChange(
  draft: CharacterBuilderDraft,
  context: CharacterBuildContext,
  level: number,
): ReconcileBuilderEditingDraftResult {
  const result = applyBuilderGraphChange(draft, context, { type: 'setLevel', level })
  if (result.status === 'resolution_unavailable' || result.status === 'reconciliation_failed') {
    return { kind: 'unchanged' }
  }
  if (result.status === 'proposal') {
    return { kind: 'proposal', proposal: result.proposal }
  }
  if (result.status === 'committed' && result.draft !== draft) {
    return { kind: 'committed', draft: result.draft }
  }
  return { kind: 'unchanged' }
}

/** Level policy and step-id reconciliation applied once when entering editing. */
export function reconcileBuilderEditingDraft(
  draft: CharacterBuilderDraft,
  context: CharacterBuildContext,
): ReconcileBuilderEditingDraftResult {
  const levelConstraints = resolveCharacterLevelConstraints({
    characterKind: context.characterKind,
    rulesScope: context.rulesScope,
    characterCreationRules: context.characterCreationRules,
  })

  let workingDraft = draft

  if (levelConstraints.mode === 'fixed' && levelConstraints.fixedLevel !== undefined) {
    if (workingDraft.class.level !== levelConstraints.fixedLevel) {
      const levelResult = applyLevelGraphChange(workingDraft, context, levelConstraints.fixedLevel)
      if (levelResult.kind === 'proposal') return levelResult
      if (levelResult.kind === 'committed') {
        workingDraft = levelResult.draft
      }
    }
  } else if (!isNonEmptyCharacterBuilderDraft(workingDraft)) {
    const defaultLevel = resolveFullBuilderDefaultLevel(context)
    if (workingDraft.class.level !== defaultLevel) {
      const levelResult = applyLevelGraphChange(workingDraft, context, defaultLevel)
      if (levelResult.kind === 'proposal') return levelResult
      if (levelResult.kind === 'committed') {
        workingDraft = levelResult.draft
      }
    }
  }

  const stepReconciled = reconcileBuilderStepId(workingDraft, context)
  if (stepReconciled && stepReconciled !== workingDraft) {
    return { kind: 'committed', draft: stepReconciled }
  }

  if (workingDraft !== draft) {
    return { kind: 'committed', draft: workingDraft }
  }

  return { kind: 'unchanged' }
}
