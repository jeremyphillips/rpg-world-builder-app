import {
  characterBuilderValidationMessages,
  formatFieldMessage,
  heritageChoiceKey,
  indexPlayableBuilderCatalog,
  resolveBuilderHeritageLabels,
  resolveBuilderSubclassAvailability,
  resolveSelectedHeritageOptionId,
  resolveTraitDisplayName,
  resolvedDisplayNameName,
  type CharacterBuildCatalogIndex,
  type CharacterBuilderDraft,
  type CharacterBuildContext,
} from '@rpg/contracts'

import { formatCatalogInvalidChildRepairCopy } from '../builder/format-catalog-invalid-child-repair.lib'

/** Stored heritage id for summary/review — includes unsupported multi-choice drafts. */
export function resolveBuilderStoredHeritageOptionId(
  draft: CharacterBuilderDraft,
  speciesId: string,
  choose: number | undefined,
): string | undefined {
  if (speciesId !== draft.species.speciesId) return undefined
  if (draft.species.heritageId) return draft.species.heritageId
  const selected = draft.choiceSelections[heritageChoiceKey(speciesId)]
  if (!selected?.length) return undefined
  if (choose === 1) return selected.length === 1 ? selected[0] : undefined
  return selected[0]
}

export type BuilderHeritageSelectionDisplay =
  | { kind: 'absent' }
  | { kind: 'verified'; groupLabel: string; optionName: string }
  | { kind: 'repair'; groupLabel: string; title: string; description: string }

export function resolvePlayableCatalogSelectionName(
  playable: ReadonlyMap<string, { name: string }>,
  entryId: string | undefined,
  notSelectedLabel: string,
): string {
  if (!entryId) return notSelectedLabel
  return playable.get(entryId)?.name ?? notSelectedLabel
}

export function resolveVerifiedBuilderSubclassName(
  draft: CharacterBuilderDraft,
  context: CharacterBuildContext,
): string | undefined {
  const subclassId = draft.class.subclassId
  if (!subclassId) return undefined

  const availability = resolveBuilderSubclassAvailability(draft, context)
  const playableName = availability?.selectableOptions.find((row) => row.id === subclassId)?.name
  if (playableName) return playableName

  return formatFieldMessage(characterBuilderValidationMessages.subclassUnavailable())
}

export function resolveBuilderHeritageSelectionDisplay(
  draft: CharacterBuilderDraft,
  context: CharacterBuildContext,
  catalogIndex: CharacterBuildCatalogIndex,
): BuilderHeritageSelectionDisplay {
  const speciesId = draft.species.speciesId
  if (!speciesId) return { kind: 'absent' }

  const catalogSpecies = catalogIndex.species.get(speciesId)
  if (!catalogSpecies) return { kind: 'absent' }

  const storedHeritageId = resolveBuilderStoredHeritageOptionId(
    draft,
    speciesId,
    catalogSpecies.heritage?.choose,
  )
  if (!storedHeritageId) return { kind: 'absent' }

  const playableSpecies = indexPlayableBuilderCatalog(context).species.get(speciesId)
  const playableHeritageOptions =
    catalogSpecies.heritage?.choose === 1 ? (playableSpecies?.heritage?.options ?? []) : []
  const hasHeritageChoiceSet =
    catalogSpecies.heritage?.choose === 1 && playableHeritageOptions.length > 0
  const heritageLabels = resolveBuilderHeritageLabels(catalogSpecies.heritage?.name)

  const verifiedHeritageId = resolveSelectedHeritageOptionId(draft, catalogSpecies, context)
  if (verifiedHeritageId) {
    const heritageOption = playableSpecies?.heritage?.options.find(
      (option) => option.id === verifiedHeritageId,
    )
    if (!heritageOption) return { kind: 'absent' }

    return {
      kind: 'verified',
      groupLabel: heritageLabels.group,
      optionName: resolvedDisplayNameName(resolveTraitDisplayName(heritageOption)),
    }
  }

  const hasAlternatives = playableHeritageOptions.length > 0
  const repair = !hasHeritageChoiceSet
    ? formatCatalogInvalidChildRepairCopy({
        variant: 'group_verification_failed',
        group: heritageLabels.group,
      })
    : formatCatalogInvalidChildRepairCopy({
        variant: 'verified_unavailable',
        kind: heritageLabels.action,
        hasAlternatives,
      })

  return {
    kind: 'repair',
    groupLabel: heritageLabels.group,
    title: repair.title,
    description: repair.description,
  }
}
