import { formatFieldMessage } from '../../../../validation/define-message'
import { indexCharacterBuildCatalog, type CharacterBuildContext } from '../context'
import { characterBuilderGraphChangeMessages } from '../messages/character-builder-graph-change-messages'
import type { CharacterBuilderDraft } from './draft'
import type { BuilderGraphChange } from './builder-graph-proposal.types'
import type {
  BuilderGraphPresentationReferences,
  BuilderStructuralIdentityLoss,
} from './builder-graph-proposal.types'
import { resolveFeatLabelAtOccurrence, resolveFeatLabelByContentId } from './apply-feat-graph-edits'

function missingCatalogContentLabel(): string {
  return formatFieldMessage(characterBuilderGraphChangeMessages.missingContentLabel())
}

function resolveSubclassLabel(subclassId: string, context: CharacterBuildContext): string {
  const subclass = indexCharacterBuildCatalog(context.catalog).subclasses.get(subclassId)
  return subclass?.name ?? missingCatalogContentLabel()
}

function resolveClassLabel(
  classId: string | undefined,
  context: CharacterBuildContext,
): string | undefined {
  if (!classId) return undefined
  return indexCharacterBuildCatalog(context.catalog).classes.get(classId)?.name
}

function resolveSpeciesLabel(
  speciesId: string | undefined,
  context: CharacterBuildContext,
): string | undefined {
  if (!speciesId) return undefined
  return indexCharacterBuildCatalog(context.catalog).species.get(speciesId)?.name
}

function subclassStructuralLossTrigger(
  change: BuilderGraphChange,
  previousSubclassId: string,
  nextSubclassId: string | undefined,
): boolean {
  if (previousSubclassId === nextSubclassId) {
    return false
  }

  switch (change.type) {
    case 'setClass':
    case 'setLevel':
      return true
    case 'setSubclass':
      return change.subclassId === undefined || change.subclassId === ''
    default:
      return false
  }
}

export function resolveBuilderStructuralIdentityLosses(args: {
  change: BuilderGraphChange
  baseDraft: CharacterBuilderDraft
  nextDraft: CharacterBuilderDraft
  context: CharacterBuildContext
}): BuilderStructuralIdentityLoss[] {
  const previousSubclassId = args.baseDraft.class.subclassId
  if (!previousSubclassId) {
    return []
  }

  const nextSubclassId = args.nextDraft.class.subclassId
  if (!subclassStructuralLossTrigger(args.change, previousSubclassId, nextSubclassId)) {
    return []
  }

  return [
    {
      kind: 'subclass',
      subclassId: previousSubclassId,
      label: resolveSubclassLabel(previousSubclassId, args.context),
    },
  ]
}

export function resolveBuilderGraphPresentationReferences(args: {
  change: BuilderGraphChange
  baseDraft: CharacterBuilderDraft
  nextDraft: CharacterBuilderDraft
  context: CharacterBuildContext
}): BuilderGraphPresentationReferences {
  const { change, baseDraft, nextDraft, context } = args

  const presentation: BuilderGraphPresentationReferences = {
    committedClassName: resolveClassLabel(baseDraft.class.classId, context),
    proposedClassName: resolveClassLabel(nextDraft.class.classId, context),
    committedLevel: baseDraft.class.level,
    proposedLevel: nextDraft.class.level,
    committedSpeciesName: resolveSpeciesLabel(baseDraft.species.speciesId, context),
    proposedSpeciesName: resolveSpeciesLabel(nextDraft.species.speciesId, context),
  }

  const previousSubclassId = baseDraft.class.subclassId
  if (previousSubclassId) {
    presentation.committedSubclassName = resolveSubclassLabel(previousSubclassId, context)
  }
  const nextSubclassId = nextDraft.class.subclassId
  if (nextSubclassId) {
    presentation.proposedSubclassName = resolveSubclassLabel(nextSubclassId, context)
  }

  if (change.type === 'setSubclass' && change.subclassId) {
    presentation.proposedSubclassName = resolveSubclassLabel(change.subclassId, context)
  }

  if (change.type === 'setFeatSelection') {
    presentation.committedFeatName = resolveFeatLabelAtOccurrence(
      baseDraft,
      context,
      change.occurrenceKey,
    )
    presentation.proposedFeatName = resolveFeatLabelByContentId(change.featId, context)
  }

  return presentation
}
