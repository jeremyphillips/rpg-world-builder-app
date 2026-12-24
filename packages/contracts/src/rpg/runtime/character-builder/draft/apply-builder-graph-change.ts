import {
  heritageChoiceKey,
  heritageSelectionKeys,
  resolveSelectedHeritageOptionId,
} from '../resolvers/species/resolve-species-heritage-choice-sets'
import { resolveBuilderSubclassAvailability } from '../resolvers/subclass/resolve-builder-subclass-availability'
import { indexPlayableBuilderCatalog } from '../preview/index-playable-builder-catalog'
import { startingEquipmentChoiceSetId } from '../equipment/starting/resolve-starting-equipment-choice-sets'
import type { CharacterBuildContext } from '../context'
import { sanitizeClassForLevel } from '../progression/character-level-policy'
import { clearSubclassIdWhenNotApplicable } from '../progression/subclass-draft-policy'
import {
  resolveCharacterBuild,
  type CharacterBuildResolution,
} from '../resolution/resolve-character-build'
import type { CharacterBuilderDraft } from './draft'
import { reconcileEquipmentForClassChange } from './apply-selected-class-change'
import type { BuilderSelectionRemoval } from './prune-invalid-builder-selections'
import { pruneSelectionsFromResolution } from './prune-selections-from-resolution'
import type {
  BuilderGraphChange,
  BuilderGraphPresentationReferences,
  BuilderStructuralIdentityLoss,
} from './builder-graph-proposal.types'
import {
  resolveBuilderGraphPresentationReferences,
  resolveBuilderStructuralIdentityLosses,
} from './resolve-builder-graph-structural-losses'
import {
  applySetAbilityScoresEdit,
  applySetFeatConfigurationEdit,
  applySetFeatSelectionEdit,
} from './apply-feat-graph-edits'
import { resolveFeatGraphConfigurationLossGroups } from './resolve-feat-graph-configuration-losses'

export type { BuilderGraphChange } from './builder-graph-proposal.types'
export type {
  BuilderGraphPresentationReferences,
  BuilderStructuralIdentityLoss,
} from './builder-graph-proposal.types'

export type BuilderGraphProposal = {
  baseDraft: CharacterBuilderDraft
  context: CharacterBuildContext
  nextDraft: CharacterBuilderDraft
  change: BuilderGraphChange
  removed: readonly BuilderSelectionRemoval[]
  structuralLosses: readonly BuilderStructuralIdentityLoss[]
  presentation: BuilderGraphPresentationReferences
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

function withoutHeritage(draft: CharacterBuilderDraft) {
  const choiceSelections = { ...draft.choiceSelections }
  for (const key of heritageSelectionKeys(draft)) delete choiceSelections[key]
  const { heritageId: _removed, ...species } = draft.species
  return { ...draft, species, choiceSelections }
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
      const cleared = withoutHeritage(draft)
      return { ...cleared, species: { ...cleared.species, speciesId: nextSpeciesId } }
    }
    case 'setHeritage': {
      const { heritageId, choiceSetId } = change
      const keys = heritageSelectionKeys(draft)
      if (
        draft.species.heritageId === heritageId &&
        (heritageId === undefined
          ? keys.length === 0
          : keys.length === 1 &&
            draft.choiceSelections[choiceSetId]?.length === 1 &&
            draft.choiceSelections[choiceSetId]?.[0] === heritageId)
      )
        return draft
      const cleared = withoutHeritage(draft)
      if (heritageId === undefined) return cleared
      return {
        ...cleared,
        species: { ...cleared.species, heritageId },
        choiceSelections: { ...cleared.choiceSelections, [choiceSetId]: [heritageId] },
      }
    }
    case 'setClass': {
      const nextClassId = change.classId || undefined
      if ((draft.class.classId ?? undefined) === nextClassId) {
        return draft
      }
      const { subclassId: _removed, ...classWithoutSubclass } = draft.class
      return {
        ...draft,
        class: {
          ...classWithoutSubclass,
          classId: nextClassId,
        },
      }
    }
    case 'setSubclass': {
      const nextSubclassId = change.subclassId || undefined
      if ((draft.class.subclassId ?? undefined) === nextSubclassId) {
        return draft
      }
      return {
        ...draft,
        class: {
          ...draft.class,
          subclassId: nextSubclassId,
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
    case 'setFeatSelection':
      return draft
    case 'setFeatConfiguration':
      return applySetFeatConfigurationEdit(draft, change.occurrenceKey, change.configuration)
    case 'setAbilityScores':
      return applySetAbilityScoresEdit(draft, change.scores)
  }
}

function reconcileGraphChangeDraft(
  draft: CharacterBuilderDraft,
  change: BuilderGraphChange,
  context: CharacterBuildContext,
): CharacterBuilderDraft {
  if (change.type === 'setFeatSelection') {
    return applySetFeatSelectionEdit(draft, context, change.occurrenceKey, change.featId)
  }

  let structuralDraft = applyStructuralGraphEdit(draft, change)

  if (structuralDraft === draft) return draft
  if (change.type === 'setLevel') {
    structuralDraft = clearSubclassIdWhenNotApplicable(structuralDraft, context)
  }

  if (draft.class.classId === structuralDraft.class.classId) {
    return structuralDraft
  }

  const nextClassId = structuralDraft.class.classId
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
  change: BuilderGraphChange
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
      const pack = args.baseDraft.equipment?.classPackage
      const automaticKey =
        pack?.state === 'selected' && pack.intent === 'automatic' && args.baseDraft.class.classId
          ? startingEquipmentChoiceSetId(args.baseDraft.class.classId)
          : undefined
      allRemoved.push(
        ...removedSelections.filter((removal) => removal.choiceSetId !== automaticKey),
      )
    }

    if (!changed) {
      const settledResolution = resolveCharacterBuild(nextDraft, args.context)
      const structuralLosses = resolveBuilderStructuralIdentityLosses({
        change: args.change,
        baseDraft: args.baseDraft,
        nextDraft,
        context: args.context,
      })
      const presentation = resolveBuilderGraphPresentationReferences({
        change: args.change,
        baseDraft: args.baseDraft,
        nextDraft,
        context: args.context,
      })
      const configurationLossGroups =
        args.change.type === 'setFeatSelection' || args.change.type === 'setFeatConfiguration'
          ? resolveFeatGraphConfigurationLossGroups({
              baseDraft: args.baseDraft,
              change: args.change,
            })
          : []

      if (
        allRemoved.length === 0 &&
        structuralLosses.length === 0 &&
        configurationLossGroups.length === 0
      ) {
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
          change: args.change,
          removed: allRemoved,
          structuralLosses,
          presentation,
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
  if (change.type === 'setHeritage') {
    const speciesId = draft.species.speciesId
    if (!speciesId || change.choiceSetId !== heritageChoiceKey(speciesId))
      return { status: 'reconciliation_failed', draft }
    if (change.heritageId !== undefined) {
      const species = indexPlayableBuilderCatalog(context).species.get(speciesId)
      if (!species || !resolveSelectedHeritageOptionId(candidateDraft, species))
        return { status: 'reconciliation_failed', draft }
    }
  }
  if (change.type === 'setSubclass' && change.subclassId !== undefined) {
    const available = resolveBuilderSubclassAvailability(draft, context)
    if (
      !available ||
      available.subclassListLookupFailed ||
      !available.selectableOptions.some((option) => option.id === change.subclassId)
    )
      return { status: 'reconciliation_failed', draft }
  }
  if (
    candidateDraft === draft &&
    change.type !== 'setHeritage' &&
    change.type !== 'setFeatConfiguration'
  ) {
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
    change,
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
