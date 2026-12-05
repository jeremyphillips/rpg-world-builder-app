import type {
  CharacterBuildContext,
  CharacterBuilderDraft,
  CharacterBuildResolution,
} from '@rpg/contracts'
import type {
  BuilderStep,
  CharacterBuilderStepId,
  CharacterBuildValidationIssue,
} from '@rpg/contracts/rpg/character-builder'

import {
  appendTouchedStepId,
  getAdjacentBuilderStepId,
} from '../lib/builder/character-builder-navigation'
import { mergeCharacterBuilderDraft } from '../lib/draft/merge-character-builder-draft'
import { validateBuilderStepSubmit } from '../lib/builder/validate-builder-step'

export type RequestBuilderStepAdvanceInput = {
  draft: CharacterBuilderDraft
  context: CharacterBuildContext
  resolution: CharacterBuildResolution
  currentStepId: CharacterBuilderStepId
  effectiveSteps: readonly BuilderStep[]
  patch?: Partial<CharacterBuilderDraft>
}

export type RequestBuilderStepAdvanceResult =
  | { status: 'advanced'; draft: CharacterBuilderDraft }
  | {
      status: 'validation_failed'
      draft: CharacterBuilderDraft
      issues: CharacterBuildValidationIssue[]
    }

/** Validates the open step against resolution, then advances `currentStepId` when allowed. */
export function requestBuilderStepAdvance({
  draft,
  context,
  resolution,
  currentStepId,
  effectiveSteps,
  patch,
}: RequestBuilderStepAdvanceInput): RequestBuilderStepAdvanceResult {
  const touchedPatch = patch
    ? {
        ...patch,
        touchedStepIds: appendTouchedStepId(draft.touchedStepIds, currentStepId),
      }
    : undefined
  const nextDraft = touchedPatch ? mergeCharacterBuilderDraft(draft, touchedPatch) : draft

  const result = validateBuilderStepSubmit(nextDraft, context, currentStepId, resolution)
  if (!result.ok) {
    return { status: 'validation_failed', draft: nextDraft, issues: result.issues }
  }

  const nextStepId = getAdjacentBuilderStepId(currentStepId, 'forward', effectiveSteps)
  if (!nextStepId) {
    return { status: 'advanced', draft: nextDraft }
  }

  return {
    status: 'advanced',
    draft: mergeCharacterBuilderDraft(nextDraft, { currentStepId: nextStepId }),
  }
}
