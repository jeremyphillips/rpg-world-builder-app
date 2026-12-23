import {
  resolveEffectiveBuilderSteps,
  resolveSurvivingBuilderStepId,
  type CharacterBuildContext,
  type CharacterBuilderDraft,
  type CharacterBuildResolution,
  type CharacterBuildValidationIssue,
} from '@rpg/contracts'
import type { CharacterBuilderStepId } from '@rpg/contracts/rpg/character-builder'

import {
  mergeValidationVisibleStepIds,
  pruneValidationVisibleStepIds,
  removeValidationVisibleStepId,
} from '../lib/builder/builder-validation-visible-steps.lib'
import { validationIssueStepIds } from '../lib/builder/character-builder-create-error.lib'
import { resolveCurrentStepId } from '../lib/builder/character-builder-navigation'
import {
  resolveStepValidationIssuesAfterDraftChange,
  validateBuilderStepSubmit,
} from '../lib/builder/validate-builder-step'
import {
  BUILDER_SESSION_VALIDATION_ALERT_HEADINGS,
  type BuilderSessionValidationState,
} from './builder-session.types'

export { BUILDER_SESSION_VALIDATION_ALERT_HEADINGS }
export type {
  BuilderSessionValidationAlertHeading,
  BuilderSessionValidationState,
} from './builder-session.types'

export function createBuilderSessionValidationState(
  partial: Partial<BuilderSessionValidationState> &
    Pick<BuilderSessionValidationState, 'issues' | 'stepIds'>,
): BuilderSessionValidationState {
  return {
    alertHeading: BUILDER_SESSION_VALIDATION_ALERT_HEADINGS.stepRequired,
    ...partial,
  }
}

function resolveActiveBuilderStepId(
  draft: CharacterBuilderDraft,
  context: CharacterBuildContext,
): CharacterBuilderStepId {
  const effectiveSteps = resolveEffectiveBuilderSteps(context, draft)
  const requestedStepId = resolveCurrentStepId(draft.currentStepId)
  return resolveSurvivingBuilderStepId(requestedStepId, effectiveSteps) ?? effectiveSteps[0]!.id
}

function validationStateEquals(
  left: BuilderSessionValidationState,
  right: BuilderSessionValidationState,
): boolean {
  return (
    left.alertHeading === right.alertHeading &&
    left.issues.length === right.issues.length &&
    left.stepIds.length === right.stepIds.length &&
    left.stepIds.every((stepId, index) => stepId === right.stepIds[index]) &&
    left.issues.every(
      (issue, index) =>
        issue.code === right.issues[index]?.code && issue.stepId === right.issues[index]?.stepId,
    )
  )
}

/** Drops resolved steps and refreshes open-step issues after draft or resolution changes. */
export function reconcileBuilderSessionValidation(
  validation: BuilderSessionValidationState,
  draft: CharacterBuilderDraft,
  context: CharacterBuildContext,
  resolution: CharacterBuildResolution,
): BuilderSessionValidationState | null {
  const prunedStepIds = pruneValidationVisibleStepIds(
    draft,
    context,
    validation.stepIds,
    resolution,
  )
  const currentStepId = resolveActiveBuilderStepId(draft, context)

  const issuesForVisibleSteps = validation.issues.filter(
    (issue) => !issue.stepId || prunedStepIds.includes(issue.stepId),
  )
  let nextIssues = issuesForVisibleSteps
  if (prunedStepIds.includes(currentStepId)) {
    nextIssues = resolveStepValidationIssuesAfterDraftChange(
      issuesForVisibleSteps,
      draft,
      context,
      currentStepId,
      resolution,
    )
  }

  const next = createBuilderSessionValidationState({
    ...validation,
    issues: nextIssues,
    stepIds: prunedStepIds,
  })

  return validationStateEquals(validation, next) ? null : next
}

export function builderSessionValidationAfterAdvanceFailure(
  validation: BuilderSessionValidationState | null,
  currentStepId: CharacterBuilderStepId,
  issues: readonly CharacterBuildValidationIssue[],
): BuilderSessionValidationState {
  const stepIds = mergeValidationVisibleStepIds(validation?.stepIds ?? [], [currentStepId])
  return createBuilderSessionValidationState({
    issues,
    stepIds,
    alertHeading: BUILDER_SESSION_VALIDATION_ALERT_HEADINGS.stepRequired,
  })
}

export function builderSessionValidationAfterAdvanceSuccess(
  validation: BuilderSessionValidationState | null,
  currentStepId: CharacterBuilderStepId,
): BuilderSessionValidationState {
  return createBuilderSessionValidationState({
    issues: [],
    stepIds: removeValidationVisibleStepId(validation?.stepIds ?? [], currentStepId),
    alertHeading: BUILDER_SESSION_VALIDATION_ALERT_HEADINGS.stepRequired,
  })
}

export function builderSessionValidationForStepNavigate(
  validation: BuilderSessionValidationState | null,
  draft: CharacterBuilderDraft,
  context: CharacterBuildContext,
  targetStepId: CharacterBuilderStepId,
  resolution: CharacterBuildResolution,
): BuilderSessionValidationState {
  const stepIds = validation?.stepIds ?? []
  const railVisibleStepIds = pruneValidationVisibleStepIds(draft, context, stepIds, resolution)

  if (railVisibleStepIds.includes(targetStepId)) {
    const result = validateBuilderStepSubmit(draft, context, targetStepId, resolution)
    return createBuilderSessionValidationState({
      issues: result.ok ? [] : result.issues,
      stepIds,
      alertHeading:
        validation?.alertHeading ?? BUILDER_SESSION_VALIDATION_ALERT_HEADINGS.stepRequired,
    })
  }

  return createBuilderSessionValidationState({
    issues: [],
    stepIds,
    alertHeading:
      validation?.alertHeading ?? BUILDER_SESSION_VALIDATION_ALERT_HEADINGS.stepRequired,
  })
}

export function builderSessionValidationForCreateAttempt(
  validation: BuilderSessionValidationState | null,
): BuilderSessionValidationState {
  return createBuilderSessionValidationState({
    issues: [],
    stepIds: validation?.stepIds ? [...validation.stepIds] : [],
    alertHeading: BUILDER_SESSION_VALIDATION_ALERT_HEADINGS.stepRequired,
  })
}

export function builderSessionValidationForSubmitBlockingIssues(
  validation: BuilderSessionValidationState | null,
  issues: readonly CharacterBuildValidationIssue[],
): BuilderSessionValidationState {
  const issueStepIds = validationIssueStepIds(issues)
  return createBuilderSessionValidationState({
    issues,
    stepIds: mergeValidationVisibleStepIds(validation?.stepIds ?? [], issueStepIds),
    alertHeading: BUILDER_SESSION_VALIDATION_ALERT_HEADINGS.stepRequired,
  })
}

export function builderSessionValidationForCreateFailure(
  issues: readonly CharacterBuildValidationIssue[],
): BuilderSessionValidationState {
  return createBuilderSessionValidationState({
    issues,
    stepIds: validationIssueStepIds(issues),
    alertHeading: BUILDER_SESSION_VALIDATION_ALERT_HEADINGS.createFailure,
  })
}
