import {
  validateCharacterBuild,
  type CharacterBuildContext,
  type CharacterBuilderDraft,
  type CharacterBuildResolution,
  type CharacterBuildValidationResult,
} from '@rpg/contracts'
import type {
  CharacterBuilderStepId,
  CharacterBuildValidationIssue,
} from '@rpg/contracts/rpg/character-builder'

export function validateBuilderStepSubmit(
  draft: CharacterBuilderDraft,
  context: CharacterBuildContext,
  stepId: CharacterBuilderStepId,
  resolution: CharacterBuildResolution,
): CharacterBuildValidationResult {
  return validateCharacterBuild(draft, context, 'stepSubmit', {
    stepId,
    resolution,
  })
}

export function validateBuilderFinalSubmit(
  draft: CharacterBuilderDraft,
  context: CharacterBuildContext,
  resolution: CharacterBuildResolution,
): CharacterBuildValidationResult {
  return validateCharacterBuild(draft, context, 'finalSubmit', { resolution })
}

export function validateBuilderDraft(
  draft: CharacterBuilderDraft,
  context: CharacterBuildContext,
  resolution: CharacterBuildResolution,
): CharacterBuildValidationResult {
  return validateCharacterBuild(draft, context, 'draft', { resolution })
}

export function resolveBuilderDraftValidationIssues(
  draft: CharacterBuilderDraft,
  context: CharacterBuildContext,
  resolution: CharacterBuildResolution,
): CharacterBuildValidationIssue[] {
  return validateBuilderDraft(draft, context, resolution).issues
}

export function issuesForStep(
  issues: readonly CharacterBuildValidationIssue[],
  stepId: CharacterBuilderStepId,
): CharacterBuildValidationIssue[] {
  return issues.filter((issue) => issue.stepId === stepId)
}

/** Replaces a step's issues after draft edits while validation is visible for that step. */
export function resolveStepValidationIssuesAfterDraftChange(
  issues: readonly CharacterBuildValidationIssue[],
  draft: CharacterBuilderDraft,
  context: CharacterBuildContext,
  stepId: CharacterBuilderStepId,
  resolution: CharacterBuildResolution,
): CharacterBuildValidationIssue[] {
  const remainingIssues = issues.filter((issue) => issue.stepId !== stepId)
  const result = validateBuilderStepSubmit(draft, context, stepId, resolution)
  return result.ok ? remainingIssues : [...remainingIssues, ...result.issues]
}
