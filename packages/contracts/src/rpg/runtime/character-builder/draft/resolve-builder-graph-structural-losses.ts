import { formatFieldMessage } from '../../../../validation/define-message'
import type { CharacterBuildContext } from '../context'
import { indexPlayableBuilderCatalog } from '../preview/index-playable-builder-catalog'
import { resolveBuilderSubclassAvailability } from '../resolvers/subclass/resolve-builder-subclass-availability'
import { resolveBuilderHeritageLabels } from '../messages/character-builder-dependent-choice-messages'
import {
  heritageSelectionKeys,
  resolveSpeciesHeritageChoiceSets,
} from '../resolvers/species/resolve-species-heritage-choice-sets'
import { indexCharacterBuildCatalog } from '../context'
import { startingEquipmentChoiceSetId } from '../equipment/starting/resolve-starting-equipment-choice-sets'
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

function subclassLabel(draft: CharacterBuilderDraft, context: CharacterBuildContext) {
  const available = resolveBuilderSubclassAvailability(draft, context)
  return available?.subclassListLookupFailed
    ? undefined
    : available?.selectableOptions.find((option) => option.id === draft.class.subclassId)?.name
}

function heritageLabels(draft: CharacterBuilderDraft, context: CharacterBuildContext) {
  const id = draft.species.speciesId
  const species = id && indexPlayableBuilderCatalog(context).species.get(id)
  const [set] = resolveSpeciesHeritageChoiceSets(
    draft,
    indexCharacterBuildCatalog(context.catalog),
    context,
  )
  return {
    ...resolveBuilderHeritageLabels(set?.label ?? (species ? species.heritage?.name : undefined)),
    name: set?.options.find((o) => o.id === draft.species.heritageId)?.label,
  }
}

export function resolveBuilderStructuralIdentityLosses(args: {
  change: BuilderGraphChange
  baseDraft: CharacterBuilderDraft
  nextDraft: CharacterBuilderDraft
  context: CharacterBuildContext
}): BuilderStructuralIdentityLoss[] {
  const { baseDraft, nextDraft, change, context } = args
  const losses: BuilderStructuralIdentityLoss[] = []
  const subclassId = baseDraft.class.subclassId
  if (
    (change.type === 'setClass' || change.type === 'setLevel') &&
    subclassId &&
    subclassId !== nextDraft.class.subclassId
  ) {
    losses.push({
      kind: 'subclass',
      subclassId,
      label: subclassLabel(baseDraft, context) ?? missingCatalogContentLabel(),
    })
  }
  if (
    change.type === 'setSpecies' &&
    (baseDraft.species.heritageId ||
      heritageSelectionKeys(baseDraft).some((key) => baseDraft.choiceSelections[key]?.length))
  ) {
    const { name, group } = heritageLabels(baseDraft, context)
    losses.push({ kind: 'heritage', group, label: name ?? missingCatalogContentLabel() })
  }
  const equipment = baseDraft.equipment
  if (
    (change.type === 'setClass' || change.type === 'setLevel') &&
    equipment &&
    equipment !== nextDraft.equipment
  ) {
    const pack = equipment.classPackage
    const key = startingEquipmentChoiceSetId(baseDraft.class.classId ?? '')
    if (
      !baseDraft.choiceSelections[key]?.length &&
      (equipment.skipped ||
        equipment.mode === 'gold' ||
        pack?.state === 'declined' ||
        (pack?.state === 'selected' && pack.intent === 'explicit'))
    ) {
      losses.push({
        kind: 'equipment',
        label: formatFieldMessage(characterBuilderGraphChangeMessages.startingEquipment()),
      })
    }
    const catalog = indexPlayableBuilderCatalog(context)
    for (const item of equipment.purchases) {
      if (
        nextDraft.equipment?.purchases.includes(item) ||
        (item.sourceMode === 'startingGold' && item.origin === 'packageConversion')
      )
        continue
      losses.push({
        kind: 'equipment',
        label: catalog.equipment.get(item.equipmentId)?.name ?? missingCatalogContentLabel(),
      })
    }
  }
  return losses
}

export function resolveBuilderGraphPresentationReferences(args: {
  change: BuilderGraphChange
  baseDraft: CharacterBuilderDraft
  nextDraft: CharacterBuilderDraft
  context: CharacterBuildContext
}): BuilderGraphPresentationReferences {
  const { change, baseDraft, nextDraft, context } = args

  const catalog = indexPlayableBuilderCatalog(context)
  const presentation: BuilderGraphPresentationReferences = {
    committedClassName: catalog.classes.get(baseDraft.class.classId ?? '')?.name,
    proposedClassName: catalog.classes.get(nextDraft.class.classId ?? '')?.name,
    committedLevel: baseDraft.class.level,
    proposedLevel: nextDraft.class.level,
    committedSpeciesName: catalog.species.get(baseDraft.species.speciesId ?? '')?.name,
    proposedSpeciesName: catalog.species.get(nextDraft.species.speciesId ?? '')?.name,
  }

  if (change.type === 'setSubclass') {
    presentation.committedSubclassName = subclassLabel(baseDraft, context)
    presentation.proposedSubclassName = subclassLabel(nextDraft, context)
  }
  if (change.type === 'setHeritage') {
    const { name, action } = heritageLabels(baseDraft, context)
    presentation.heritageAction = action
    presentation.committedHeritageName = name
    presentation.proposedHeritageName = heritageLabels(nextDraft, context).name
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
