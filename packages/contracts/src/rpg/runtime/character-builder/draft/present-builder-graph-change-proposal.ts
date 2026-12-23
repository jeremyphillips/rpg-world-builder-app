import { formatFieldMessage } from '../../../../validation/define-message'
import type { ChoiceSet, ChoiceType } from '../choice-set'
import { indexCharacterBuildCatalog } from '../context'
import { characterBuilderGraphChangeMessages } from '../messages/character-builder-graph-change-messages'
import { formatChoiceSetProvenanceParentContext } from '../../character/sheet/format-selection-source-label'
import { resolveCharacterBuild } from '../resolution/resolve-character-build'
import type { BuilderGraphProposal } from './apply-builder-graph-change'
import type { BuilderSelectionRemoval } from './prune-invalid-builder-selections'
import { resolveFeatGraphConfigurationLossGroups } from './resolve-feat-graph-configuration-losses'

export type BuilderGraphChangeLossGroup = {
  categoryLabel: string
  lines: readonly string[]
}

export type BuilderGraphChangePresentation = {
  headline: string
  description: string
  confirmLabel: string
  cancelLabel: string
  lossGroups: readonly BuilderGraphChangeLossGroup[]
}

type GraphChangeLossCategoryMessage =
  | typeof characterBuilderGraphChangeMessages.lossCategorySkills
  | typeof characterBuilderGraphChangeMessages.lossCategoryFeats
  | typeof characterBuilderGraphChangeMessages.lossCategoryLanguages
  | typeof characterBuilderGraphChangeMessages.lossCategoryProficiencies
  | typeof characterBuilderGraphChangeMessages.lossCategorySpells
  | typeof characterBuilderGraphChangeMessages.lossCategoryEquipment
  | typeof characterBuilderGraphChangeMessages.lossCategoryChoices

const CHOICE_TYPE_CATEGORY_MESSAGE: Partial<Record<ChoiceType, GraphChangeLossCategoryMessage>> = {
  skillProficiency: characterBuilderGraphChangeMessages.lossCategorySkills,
  feat: characterBuilderGraphChangeMessages.lossCategoryFeats,
  language: characterBuilderGraphChangeMessages.lossCategoryLanguages,
  weaponProficiency: characterBuilderGraphChangeMessages.lossCategoryProficiencies,
  toolProficiency: characterBuilderGraphChangeMessages.lossCategoryProficiencies,
  armorTraining: characterBuilderGraphChangeMessages.lossCategoryProficiencies,
  cantrip: characterBuilderGraphChangeMessages.lossCategorySpells,
  spell: characterBuilderGraphChangeMessages.lossCategorySpells,
  equipment: characterBuilderGraphChangeMessages.lossCategoryEquipment,
  trait: characterBuilderGraphChangeMessages.lossCategoryChoices,
}

function categoryLabelForChoiceType(choiceType: ChoiceType | undefined): string {
  const message =
    (choiceType && CHOICE_TYPE_CATEGORY_MESSAGE[choiceType]) ??
    characterBuilderGraphChangeMessages.lossCategoryChoices
  return formatFieldMessage(message())
}

function resolveOptionLabel(
  optionId: string,
  choiceSet: ChoiceSet | undefined,
  catalogIndex: ReturnType<typeof indexCharacterBuildCatalog>,
): string {
  const fromChoiceSet = choiceSet?.options.find((option) => option.id === optionId)?.label
  if (fromChoiceSet) {
    return fromChoiceSet
  }

  if (choiceSet?.choiceType === 'skillProficiency') {
    const byId = catalogIndex.skillProficiencies.get(optionId)
    if (byId) {
      return byId.name
    }
    for (const skill of catalogIndex.skillProficiencies.values()) {
      if (skill.slug === optionId) {
        return skill.name
      }
    }
  }

  if (choiceSet?.choiceType === 'feat') {
    const feat = catalogIndex.featsBySlug.get(optionId)
    if (feat) {
      return feat.name
    }
  }

  return formatFieldMessage(characterBuilderGraphChangeMessages.missingContentLabel())
}

function formatRemovalLine(
  removal: BuilderSelectionRemoval,
  choiceSet: ChoiceSet | undefined,
  catalogIndex: ReturnType<typeof indexCharacterBuildCatalog>,
): string[] {
  const source =
    (choiceSet?.provenance && formatChoiceSetProvenanceParentContext(choiceSet.provenance)) ||
    choiceSet?.provenance?.ownerLabel

  return removal.removedOptionIds.map((optionId) => {
    const label = resolveOptionLabel(optionId, choiceSet, catalogIndex)
    if (source) {
      return formatFieldMessage(
        characterBuilderGraphChangeMessages.lossLineWithSource({ label, source }),
      )
    }
    return label
  })
}

function groupChoiceSetRemovals(
  proposal: BuilderGraphProposal,
  choiceSetsById: ReadonlyMap<string, ChoiceSet>,
  catalogIndex: ReturnType<typeof indexCharacterBuildCatalog>,
): BuilderGraphChangeLossGroup[] {
  const groups = new Map<string, string[]>()
  const seenLines = new Set<string>()

  for (const removal of proposal.removed) {
    const choiceSet = choiceSetsById.get(removal.choiceSetId)
    const category = categoryLabelForChoiceType(choiceSet?.choiceType)
    const lines = formatRemovalLine(removal, choiceSet, catalogIndex)
    const bucket = groups.get(category) ?? []
    for (const line of lines) {
      if (seenLines.has(line)) {
        continue
      }
      seenLines.add(line)
      bucket.push(line)
    }
    groups.set(category, bucket)
  }

  return [...groups.entries()]
    .filter(([, lines]) => lines.length > 0)
    .map(([categoryLabel, lines]) => ({ categoryLabel, lines }))
}

function resolveActionLabels(
  proposal: BuilderGraphProposal,
): Pick<BuilderGraphChangePresentation, 'headline' | 'confirmLabel' | 'cancelLabel'> {
  const { change, presentation } = proposal

  switch (change.type) {
    case 'setClass': {
      const nextClassName =
        presentation.proposedClassName ??
        formatFieldMessage(characterBuilderGraphChangeMessages.missingContentLabel())
      const committedClassName =
        presentation.committedClassName ??
        formatFieldMessage(characterBuilderGraphChangeMessages.missingContentLabel())
      return {
        headline: formatFieldMessage(
          characterBuilderGraphChangeMessages.changeClassHeadline({ nextClassName }),
        ),
        confirmLabel: formatFieldMessage(characterBuilderGraphChangeMessages.changeClassLabel()),
        cancelLabel: formatFieldMessage(
          characterBuilderGraphChangeMessages.keepClassLabel({ className: committedClassName }),
        ),
      }
    }
    case 'setLevel': {
      const fromLevel = presentation.committedLevel ?? proposal.baseDraft.class.level
      const toLevel = presentation.proposedLevel ?? proposal.nextDraft.class.level
      return {
        headline: formatFieldMessage(
          characterBuilderGraphChangeMessages.changeLevelHeadlineWithFrom({
            fromLevel,
            toLevel,
          }),
        ),
        confirmLabel: formatFieldMessage(characterBuilderGraphChangeMessages.changeLevelLabel()),
        cancelLabel: formatFieldMessage(
          characterBuilderGraphChangeMessages.keepCurrentLevelLabel(),
        ),
      }
    }
    case 'setSpecies': {
      const nextSpeciesName =
        presentation.proposedSpeciesName ??
        formatFieldMessage(characterBuilderGraphChangeMessages.missingContentLabel())
      const committedSpeciesName =
        presentation.committedSpeciesName ??
        formatFieldMessage(characterBuilderGraphChangeMessages.missingContentLabel())
      return {
        headline: formatFieldMessage(
          characterBuilderGraphChangeMessages.changeSpeciesHeadline({ nextSpeciesName }),
        ),
        confirmLabel: formatFieldMessage(characterBuilderGraphChangeMessages.changeSpeciesLabel()),
        cancelLabel: formatFieldMessage(
          characterBuilderGraphChangeMessages.keepCurrentSpeciesLabel({
            speciesName: committedSpeciesName,
          }),
        ),
      }
    }
    case 'setHeritage': {
      const heritageName =
        presentation.committedHeritageName ??
        formatFieldMessage(characterBuilderGraphChangeMessages.missingContentLabel())
      return {
        headline: formatFieldMessage(characterBuilderGraphChangeMessages.changeHeritageHeadline()),
        confirmLabel: formatFieldMessage(characterBuilderGraphChangeMessages.changeHeritageLabel()),
        cancelLabel: formatFieldMessage(
          characterBuilderGraphChangeMessages.keepCurrentHeritageLabel({ heritageName }),
        ),
      }
    }
    case 'setFeatSelection': {
      const committedFeatName =
        presentation.committedFeatName ??
        formatFieldMessage(characterBuilderGraphChangeMessages.missingContentLabel())
      const proposedFeatName =
        presentation.proposedFeatName ??
        formatFieldMessage(characterBuilderGraphChangeMessages.missingContentLabel())
      return {
        headline: formatFieldMessage(
          change.featId === undefined
            ? characterBuilderGraphChangeMessages.removeFeatHeadline({
                featName: committedFeatName,
              })
            : characterBuilderGraphChangeMessages.replaceFeatHeadline({
                committedFeatName,
                proposedFeatName,
              }),
        ),
        confirmLabel: formatFieldMessage(
          change.featId === undefined
            ? characterBuilderGraphChangeMessages.removeFeatLabel()
            : characterBuilderGraphChangeMessages.replaceFeatLabel(),
        ),
        cancelLabel: formatFieldMessage(
          characterBuilderGraphChangeMessages.keepFeatLabel({
            featName: committedFeatName,
          }),
        ),
      }
    }
    case 'setFeatConfiguration': {
      return {
        headline: formatFieldMessage(
          characterBuilderGraphChangeMessages.changeFeatBranchHeadline(),
        ),
        confirmLabel: formatFieldMessage(
          characterBuilderGraphChangeMessages.changeFeatBranchLabel(),
        ),
        cancelLabel: formatFieldMessage(characterBuilderGraphChangeMessages.keepFeatBranchLabel()),
      }
    }
    case 'setAbilityScores': {
      return {
        headline: formatFieldMessage(
          characterBuilderGraphChangeMessages.changeAbilityScoresHeadline(),
        ),
        confirmLabel: formatFieldMessage(
          characterBuilderGraphChangeMessages.changeAbilityScoresLabel(),
        ),
        cancelLabel: formatFieldMessage(
          characterBuilderGraphChangeMessages.keepAbilityScoresLabel(),
        ),
      }
    }
    case 'setSubclass': {
      const committedSubclassName =
        presentation.committedSubclassName ??
        formatFieldMessage(characterBuilderGraphChangeMessages.missingContentLabel())
      const isRemoval = change.subclassId === undefined || change.subclassId === ''
      if (isRemoval) {
        return {
          headline: formatFieldMessage(
            characterBuilderGraphChangeMessages.removeSubclassHeadline(),
          ),
          confirmLabel: formatFieldMessage(
            characterBuilderGraphChangeMessages.removeSubclassLabel(),
          ),
          cancelLabel: formatFieldMessage(
            characterBuilderGraphChangeMessages.keepSubclassLabel({
              subclassName: committedSubclassName,
            }),
          ),
        }
      }
      const nextSubclassName =
        presentation.proposedSubclassName ??
        formatFieldMessage(characterBuilderGraphChangeMessages.missingContentLabel())
      return {
        headline: formatFieldMessage(
          characterBuilderGraphChangeMessages.changeSubclassHeadline({ nextSubclassName }),
        ),
        confirmLabel: formatFieldMessage(characterBuilderGraphChangeMessages.changeSubclassLabel()),
        cancelLabel: formatFieldMessage(
          characterBuilderGraphChangeMessages.keepSubclassLabel({
            subclassName: committedSubclassName,
          }),
        ),
      }
    }
  }
}

export function presentBuilderGraphChangeProposal(
  proposal: BuilderGraphProposal,
): BuilderGraphChangePresentation {
  const catalogIndex = indexCharacterBuildCatalog(proposal.context.catalog)
  const baseResolution = resolveCharacterBuild(proposal.baseDraft, proposal.context)
  const choiceSets =
    baseResolution.catalog !== 'unavailable' && baseResolution.choices.status === 'ready'
      ? baseResolution.choices.choiceSets
      : []
  const choiceSetsById = new Map(choiceSets.map((choiceSet) => [choiceSet.id, choiceSet]))

  const structuralGroup: BuilderGraphChangeLossGroup | null =
    proposal.structuralLosses.length > 0
      ? {
          categoryLabel: formatFieldMessage(
            characterBuilderGraphChangeMessages.lossCategorySubclass(),
          ),
          lines: proposal.structuralLosses.map((loss) => loss.label),
        }
      : null

  const removalGroups = groupChoiceSetRemovals(proposal, choiceSetsById, catalogIndex)
  const configurationLossGroups =
    proposal.change.type === 'setFeatSelection' || proposal.change.type === 'setFeatConfiguration'
      ? resolveFeatGraphConfigurationLossGroups({
          baseDraft: proposal.baseDraft,
          change: proposal.change,
        })
      : []
  const lossGroups = [
    ...(structuralGroup ? [structuralGroup] : []),
    ...configurationLossGroups,
    ...removalGroups,
  ]

  return {
    ...resolveActionLabels(proposal),
    description: formatFieldMessage(
      characterBuilderGraphChangeMessages.changeConfirmationDescription(),
    ),
    lossGroups,
  }
}
