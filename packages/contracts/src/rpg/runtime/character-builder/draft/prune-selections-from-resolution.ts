import { choiceSetStatusById, type ChoiceSetStatus } from '../resolution/choice-set-status'
import type { CharacterBuildResolution } from '../resolution/resolve-character-build'
import type { CharacterBuilderDraft } from './draft'
import type { BuilderSelectionRemoval } from './prune-invalid-builder-selections'

export type PruneSelectionsFromResolutionResult = {
  nextDraft: CharacterBuilderDraft
  removedSelections: BuilderSelectionRemoval[]
  changed: boolean
}

function removalsForChoiceSet(args: {
  choiceSetId: string
  previousIds: readonly string[]
  status: ChoiceSetStatus | undefined
  wholeSetUnavailable: boolean
  label?: string
}): { keptIds: string[]; removal: BuilderSelectionRemoval | null } {
  if (args.wholeSetUnavailable) {
    if (args.previousIds.length === 0) {
      return { keptIds: [], removal: null }
    }
    return {
      keptIds: [],
      removal: {
        choiceSetId: args.choiceSetId,
        removedOptionIds: [...args.previousIds],
        reason: 'choice_set_unavailable',
        label: args.label,
      },
    }
  }

  if (!args.status) {
    return { keptIds: [...args.previousIds], removal: null }
  }

  const keptIds = [...args.status.validSelectedIds]
  const keptSet = new Set(keptIds)
  const removedOptionIds = args.previousIds.filter((optionId) => !keptSet.has(optionId))

  if (removedOptionIds.length === 0 && keptIds.length === args.previousIds.length) {
    return { keptIds, removal: null }
  }

  return {
    keptIds,
    removal:
      removedOptionIds.length > 0
        ? {
            choiceSetId: args.choiceSetId,
            removedOptionIds,
            reason: 'option_not_in_choice_set',
            label: args.label,
          }
        : null,
  }
}

/** Drops stale, duplicate, and unavailable choice-set selections using resolution statuses. */
export function pruneSelectionsFromResolution(
  candidateDraft: CharacterBuilderDraft,
  resolution: CharacterBuildResolution,
): PruneSelectionsFromResolutionResult {
  if (resolution.catalog === 'unavailable' || resolution.choices.status === 'unavailable') {
    return {
      nextDraft: candidateDraft,
      removedSelections: [],
      changed: false,
    }
  }

  const choiceSetsById = new Map(
    resolution.choices.choiceSets.map((choiceSet) => [choiceSet.id, choiceSet]),
  )
  const statusesById = choiceSetStatusById(resolution.choices.statuses)
  const removedSelections: BuilderSelectionRemoval[] = []
  const nextChoiceSelections: CharacterBuilderDraft['choiceSelections'] = {}
  let changed = false

  for (const [choiceSetId, selectedIds] of Object.entries(candidateDraft.choiceSelections)) {
    const choiceSet = choiceSetsById.get(choiceSetId)
    const { keptIds, removal } = removalsForChoiceSet({
      choiceSetId,
      previousIds: selectedIds,
      status: statusesById.get(choiceSetId),
      wholeSetUnavailable: choiceSet === undefined,
      label: choiceSet?.label,
    })

    if (removal) {
      removedSelections.push(removal)
      changed = true
    } else if (keptIds.length !== selectedIds.length) {
      changed = true
    }

    if (keptIds.length > 0) {
      nextChoiceSelections[choiceSetId] = keptIds
    }
  }

  if (!changed) {
    return {
      nextDraft: candidateDraft,
      removedSelections: [],
      changed: false,
    }
  }

  return {
    nextDraft: {
      ...candidateDraft,
      choiceSelections: nextChoiceSelections,
    },
    removedSelections,
    changed: true,
  }
}
