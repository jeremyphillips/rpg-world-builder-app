import type { CharacterBuildContext } from '../context'
import { sanitizeClassForLevel } from '../progression/character-level-policy'
import {
  resolveCharacterBuild,
  type CharacterBuildResolution,
} from '../resolution/resolve-character-build'
import type { CharacterBuilderDraft } from './draft'
import { reconcileEquipmentForClassChange } from './apply-selected-class-change'
import type { BuilderSelectionRemoval } from './prune-invalid-builder-selections'
import { pruneSelectionsFromResolution } from './prune-selections-from-resolution'

export type BuilderGraphChange =
  | { type: 'setSpecies'; speciesId: string | undefined }
  | { type: 'setHeritage'; heritageId: string; choiceSetId: string }
  | { type: 'setClass'; classId: string | undefined }
  | { type: 'setLevel'; level: number }

export type BuilderGraphProposal = {
  baseDraft: CharacterBuilderDraft
  context: CharacterBuildContext
  nextDraft: CharacterBuilderDraft
  removed: readonly BuilderSelectionRemoval[]
  resolution: CharacterBuildResolution
}

export type BuilderGraphChangeResult =
  | { status: 'resolution_unavailable'; draft: CharacterBuilderDraft }
  | { status: 'reconciliation_failed'; draft: CharacterBuilderDraft }
  | {
      status: 'committed'
      draft: CharacterBuilderDraft
      resolution: CharacterBuildResolution
    }
  | { status: 'proposal'; proposal: BuilderGraphProposal }

export type BuilderGraphProposalConfirmResult =
  | { status: 'committed'; draft: CharacterBuilderDraft; resolution: CharacterBuildResolution }
  | { status: 'discarded' }

function countSelectedChoiceIds(draft: CharacterBuilderDraft): number {
  return Object.values(draft.choiceSelections).reduce((total, ids) => total + ids.length, 0)
}

function applyStructuralGraphEdit(
  draft: CharacterBuilderDraft,
  change: BuilderGraphChange,
): CharacterBuilderDraft {
  switch (change.type) {
    case 'setSpecies': {
      const nextSpeciesId = change.speciesId || undefined
      if ((draft.species.speciesId ?? undefined) === nextSpeciesId) {
        return draft
      }
      return {
        ...draft,
        species: {
          ...draft.species,
          speciesId: nextSpeciesId,
          heritageId: undefined,
        },
      }
    }
    case 'setHeritage':
      return {
        ...draft,
        species: {
          ...draft.species,
          heritageId: change.heritageId,
        },
        choiceSelections: {
          ...draft.choiceSelections,
          [change.choiceSetId]: [change.heritageId],
        },
      }
    case 'setClass': {
      const nextClassId = change.classId || undefined
      if ((draft.class.classId ?? undefined) === nextClassId) {
        return draft
      }
      return {
        ...draft,
        class: {
          ...draft.class,
          classId: nextClassId,
        },
      }
    }
    case 'setLevel':
      if (change.level === draft.class.level) {
        return draft
      }
      return sanitizeClassForLevel({
        ...draft,
        class: {
          ...draft.class,
          level: change.level,
        },
      })
  }
}

function reconcileGraphChangeDraft(
  draft: CharacterBuilderDraft,
  change: BuilderGraphChange,
  context: CharacterBuildContext,
): CharacterBuilderDraft {
  const structuralDraft = applyStructuralGraphEdit(draft, change)

  if (change.type !== 'setClass') {
    return structuralDraft
  }

  const nextClassId = change.classId || undefined
  return {
    ...structuralDraft,
    equipment: reconcileEquipmentForClassChange({
      equipment: structuralDraft.equipment,
      previous: {
        classId: draft.class.classId,
        level: draft.class.level,
      },
      next: {
        classId: nextClassId,
        level: structuralDraft.class.level,
      },
      context,
    }),
  }
}

function reconcileUntilStable(args: {
  baseDraft: CharacterBuilderDraft
  candidateDraft: CharacterBuilderDraft
  context: CharacterBuildContext
}): BuilderGraphChangeResult {
  const iterationCap = countSelectedChoiceIds(args.candidateDraft) + 1
  let candidateDraft = args.candidateDraft
  const allRemoved: BuilderSelectionRemoval[] = []

  for (let iteration = 0; iteration < iterationCap; iteration += 1) {
    const resolution = resolveCharacterBuild(candidateDraft, args.context)
    const { nextDraft, removedSelections, changed } = pruneSelectionsFromResolution(
      candidateDraft,
      resolution,
    )

    if (removedSelections.length > 0) {
      allRemoved.push(...removedSelections)
    }

    if (!changed) {
      const settledResolution = resolveCharacterBuild(nextDraft, args.context)
      if (allRemoved.length === 0) {
        return {
          status: 'committed',
          draft: nextDraft,
          resolution: settledResolution,
        }
      }

      return {
        status: 'proposal',
        proposal: {
          baseDraft: args.baseDraft,
          context: args.context,
          nextDraft,
          removed: allRemoved,
          resolution: settledResolution,
        },
      }
    }

    candidateDraft = nextDraft
  }

  return {
    status: 'reconciliation_failed',
    draft: args.baseDraft,
  }
}

export function applyBuilderGraphChange(
  draft: CharacterBuilderDraft,
  context: CharacterBuildContext,
  change: BuilderGraphChange,
): BuilderGraphChangeResult {
  const initialResolution = resolveCharacterBuild(draft, context)
  if (initialResolution.catalog === 'unavailable') {
    return { status: 'resolution_unavailable', draft }
  }

  const candidateDraft = reconcileGraphChangeDraft(draft, change, context)
  if (candidateDraft === draft && change.type !== 'setHeritage') {
    const unchangedResolution = resolveCharacterBuild(draft, context)
    return {
      status: 'committed',
      draft,
      resolution: unchangedResolution,
    }
  }

  return reconcileUntilStable({
    baseDraft: draft,
    candidateDraft,
    context,
  })
}

export function confirmBuilderGraphProposal(
  proposal: BuilderGraphProposal,
  currentDraft: CharacterBuilderDraft,
  currentContext: CharacterBuildContext,
): BuilderGraphProposalConfirmResult {
  if (proposal.baseDraft !== currentDraft || proposal.context !== currentContext) {
    return { status: 'discarded' }
  }

  return {
    status: 'committed',
    draft: proposal.nextDraft,
    resolution: proposal.resolution,
  }
}
