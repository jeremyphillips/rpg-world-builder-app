import type { CharacterBuilderDraft } from '@rpg/contracts'

import { withChoiceSetSelections } from './choice-set-selections'

/** Patch for selecting a heritage option; syncs choiceSelections and heritageId. */
export function buildHeritageSelectionPatch(
  draft: CharacterBuilderDraft,
  choiceSetId: string,
  optionId: string,
): Partial<CharacterBuilderDraft> {
  return {
    choiceSelections: withChoiceSetSelections(draft, choiceSetId, [optionId]),
    species: {
      ...draft.species,
      heritageId: optionId,
    },
  }
}
