import type { CharacterBuildContext } from '../context'
import { resolveCharacterBuild } from '../resolution/resolve-character-build'
import type { CharacterBuilderDraft } from './draft'
import { pruneSelectionsFromResolution } from './prune-selections-from-resolution'

export type BuilderSelectionRemovalReason = 'choice_set_unavailable' | 'option_not_in_choice_set'

export type BuilderSelectionRemoval = {
  choiceSetId: string
  removedOptionIds: string[]
  reason: BuilderSelectionRemovalReason
  label?: string
}

export type PruneInvalidBuilderSelectionsResult = {
  nextDraft: CharacterBuilderDraft
  removedSelections: BuilderSelectionRemoval[]
}

/**
 * Evaluates a complete candidate draft against the current choice-set graph.
 * Does not apply patches — callers supply the post-change draft.
 */
export function pruneInvalidBuilderSelections(
  candidateDraft: CharacterBuilderDraft,
  context: CharacterBuildContext,
): PruneInvalidBuilderSelectionsResult {
  const resolution = resolveCharacterBuild(candidateDraft, context)
  const { nextDraft, removedSelections } = pruneSelectionsFromResolution(candidateDraft, resolution)

  return {
    nextDraft,
    removedSelections,
  }
}
