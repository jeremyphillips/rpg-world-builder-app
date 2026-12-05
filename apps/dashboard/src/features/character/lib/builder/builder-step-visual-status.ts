import {
  BUILDER_STEP_READINESS_STEP_IDS,
  isBuilderStepComplete,
  resolutionChoiceSets,
  resolveBuilderStandardArray,
  resolveBuilderStepReadiness,
  type BuilderStepReadiness,
  type BuilderStepReadinessState,
  type BuilderStepReadinessStepId,
  type CharacterBuildCatalogIndex,
  type CharacterBuildContext,
  type CharacterBuilderDraft,
  type CharacterBuildResolution,
} from '@rpg/contracts'
import type {
  CharacterBuilderStepId,
  CharacterBuildValidationIssue,
} from '@rpg/contracts/rpg/character-builder'

export type StepStatus = 'idle' | 'active' | 'complete' | 'error' | 'locked'

export type ResolveStepVisualStatusInput = {
  stepId: CharacterBuilderStepId
  draft: CharacterBuilderDraft
  currentStepId: CharacterBuilderStepId
  context: CharacterBuildContext
  resolution: CharacterBuildResolution | null
  draftValidationIssues: CharacterBuildValidationIssue[]
  validationVisibleStepIds: readonly CharacterBuilderStepId[]
  catalogIndex: CharacterBuildCatalogIndex
}

const READINESS_STEP_IDS = new Set<CharacterBuilderStepId>(BUILDER_STEP_READINESS_STEP_IDS)

function isReadinessStep(stepId: CharacterBuilderStepId): stepId is BuilderStepReadinessStepId {
  return READINESS_STEP_IDS.has(stepId)
}

function stepStatusFromReadiness(
  readiness: BuilderStepReadiness,
  stepId: CharacterBuilderStepId,
  currentStepId: CharacterBuilderStepId,
): StepStatus | null {
  switch (readiness) {
    case 'notApplicable':
      return 'locked'
    case 'readyEmpty':
    case 'complete':
      return 'complete'
    case 'blocked':
      return currentStepId === stepId ? 'active' : 'idle'
    case 'readyWithChoices':
      return null
  }
}

function hasValidationVisibleError(
  stepId: CharacterBuilderStepId,
  validationVisibleStepIds: readonly CharacterBuilderStepId[],
): boolean {
  return validationVisibleStepIds.includes(stepId)
}

function hasDraftValidationIssues(
  stepId: CharacterBuilderStepId,
  draftValidationIssues: CharacterBuildValidationIssue[],
): boolean {
  return draftValidationIssues.some((issue) => issue.stepId === stepId)
}

function resolveReadinessState(
  stepId: CharacterBuilderStepId,
  draft: CharacterBuilderDraft,
  context: CharacterBuildContext,
  resolution: CharacterBuildResolution | null,
): BuilderStepReadinessState | null {
  if (!isReadinessStep(stepId) || resolution === null) {
    return null
  }

  const choiceSets = resolutionChoiceSets(resolution) ?? []
  return resolveBuilderStepReadiness(stepId, draft, context, choiceSets)
}

function resolveReadinessVisualStatus(
  readiness: BuilderStepReadiness,
  stepId: CharacterBuilderStepId,
  currentStepId: CharacterBuilderStepId,
  draftValidationIssues: CharacterBuildValidationIssue[],
): StepStatus | null {
  const readinessStatus = stepStatusFromReadiness(readiness, stepId, currentStepId)
  if (readinessStatus === null) {
    return null
  }

  if (readinessStatus === 'complete' && hasDraftValidationIssues(stepId, draftValidationIssues)) {
    return currentStepId === stepId ? 'active' : 'idle'
  }

  return readinessStatus
}

function resolveIncompleteVisualStatus(
  stepId: CharacterBuilderStepId,
  draft: CharacterBuilderDraft,
  currentStepId: CharacterBuilderStepId,
  resolution: CharacterBuildResolution | null,
  draftValidationIssues: CharacterBuildValidationIssue[],
  standardArray: readonly number[],
): StepStatus {
  const isComplete = isBuilderStepComplete(stepId, draft, resolution, { standardArray })
  if (isComplete && !hasDraftValidationIssues(stepId, draftValidationIssues)) {
    return 'complete'
  }

  return currentStepId === stepId ? 'active' : 'idle'
}

export function resolveStepVisualStatus({
  stepId,
  draft,
  currentStepId,
  context,
  resolution,
  draftValidationIssues,
  validationVisibleStepIds,
  catalogIndex: _catalogIndex,
}: ResolveStepVisualStatusInput): StepStatus {
  const standardArray = resolveBuilderStandardArray(context, draft.class.level)
  const readinessState = resolveReadinessState(stepId, draft, context, resolution)

  if (readinessState?.readiness === 'notApplicable') {
    return 'locked'
  }

  if (hasValidationVisibleError(stepId, validationVisibleStepIds)) {
    return 'error'
  }

  if (readinessState) {
    const readinessStatus = resolveReadinessVisualStatus(
      readinessState.readiness,
      stepId,
      currentStepId,
      draftValidationIssues,
    )
    if (readinessStatus !== null) {
      return readinessStatus
    }
  }

  return resolveIncompleteVisualStatus(
    stepId,
    draft,
    currentStepId,
    resolution,
    draftValidationIssues,
    standardArray,
  )
}

export const STEP_STATUS_ARIA_LABELS: Record<StepStatus, string> = {
  idle: 'not started',
  active: 'current step',
  complete: 'complete',
  error: 'has blocking validation issues',
  locked: 'not applicable',
}

export function stepStatusAriaLabel(stepLabel: string, status: StepStatus): string {
  return `${stepLabel}, ${STEP_STATUS_ARIA_LABELS[status]}`
}
