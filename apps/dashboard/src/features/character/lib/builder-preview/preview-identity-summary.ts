import {
  characterBuilderValidationMessages,
  formatFieldMessage,
  getAlignmentLabel,
  formatCharacterSummary,
  resolveBuilderCharacterSummaryParts,
  type CharacterBuildCatalogIndex,
  type CharacterBuilderDraft,
  type CharacterBuildContext,
  indexPlayableBuilderCatalog,
  resolveBuilderSubclassAvailability,
  resolveSelectedHeritageOptionId,
  resolveTraitDisplayName,
  resolvedDisplayNameName,
} from '@rpg/contracts'
import { joinInlineMetadata } from '@rpg/contracts/primitives'
import { PREVIEW_RAIL_EMPTY_TEXT } from '@rpg/ui'

import {
  formatCharacterSummaryFromCatalog,
  resolveDashboardCharacterSummaryParts,
} from '../display/character-summary.lib'
import { resolvePlayableCatalogSelectionName } from './builder-identity-selection-display.lib'

export const PREVIEW_UNNAMED_CHARACTER = 'Unnamed character'

function createBuilderSummaryLabelLookup(
  draft: CharacterBuilderDraft,
  catalogIndex: CharacterBuildCatalogIndex,
  context: CharacterBuildContext,
): Parameters<typeof resolveBuilderCharacterSummaryParts>[1] {
  const playable = indexPlayableBuilderCatalog(context)

  return {
    speciesName: (speciesId) => playable.species.get(speciesId)?.name,
    heritageName: (speciesId, heritageId) => {
      const species = catalogIndex.species.get(speciesId)
      const heritageOption = playable.species
        .get(speciesId)
        ?.heritage?.options.find((option) => option.id === heritageId)

      if (
        !species ||
        !heritageOption ||
        resolveSelectedHeritageOptionId(draft, species, context) !== heritageId
      )
        return undefined
      return resolvedDisplayNameName(resolveTraitDisplayName(heritageOption))
    },
    className: (classId) => playable.classes.get(classId)?.name,
    subclassName: (subclassId) => {
      const availability = resolveBuilderSubclassAvailability(draft, context)
      const playableName = availability?.selectableOptions.find(
        (row) => row.id === subclassId,
      )?.name
      if (playableName) return playableName
      if (draft.class.subclassId !== subclassId) return undefined
      return formatFieldMessage(characterBuilderValidationMessages.subclassUnavailable())
    },
  }
}

export function getPreviewIdentityName(draft: CharacterBuilderDraft): string {
  const name = draft.identity.name?.trim()
  return name || PREVIEW_UNNAMED_CHARACTER
}

export function getPreviewLevelClassLine(
  draft: CharacterBuilderDraft,
  catalogIndex: CharacterBuildCatalogIndex,
  context: CharacterBuildContext,
): string {
  const level = draft.class.level

  if (!draft.class.classId) {
    return joinInlineMetadata([`Level ${level}`, PREVIEW_RAIL_EMPTY_TEXT])
  }

  const parts = resolveBuilderCharacterSummaryParts(
    draft,
    createBuilderSummaryLabelLookup(draft, catalogIndex, context),
  )

  return formatCharacterSummary({ classes: parts.classes })
}

export function getPreviewSpeciesLine(
  draft: CharacterBuilderDraft,
  context: CharacterBuildContext,
): string {
  if (!draft.species.speciesId) {
    return PREVIEW_RAIL_EMPTY_TEXT
  }

  return resolvePlayableCatalogSelectionName(
    indexPlayableBuilderCatalog(context).species,
    draft.species.speciesId,
    PREVIEW_RAIL_EMPTY_TEXT,
  )
}

export function getPreviewAlignmentLine(draft: CharacterBuilderDraft): string {
  const alignment = draft.identity.alignment
  return alignment ? getAlignmentLabel(alignment) : PREVIEW_RAIL_EMPTY_TEXT
}

/** Canonical roster/card summary for a partial builder draft (species + class/level). */
export function formatBuilderDraftCharacterSummary(
  draft: CharacterBuilderDraft,
  catalogIndex: CharacterBuildCatalogIndex,
  context: CharacterBuildContext,
): string {
  return formatCharacterSummary(
    resolveBuilderCharacterSummaryParts(
      draft,
      createBuilderSummaryLabelLookup(draft, catalogIndex, context),
    ),
  )
}

/** @internal Exported for adapter parity tests. */
export function resolveBuilderPreviewSummaryParts(
  draft: CharacterBuilderDraft,
  catalogIndex: CharacterBuildCatalogIndex,
  context: CharacterBuildContext,
) {
  return resolveBuilderCharacterSummaryParts(
    draft,
    createBuilderSummaryLabelLookup(draft, catalogIndex, context),
  )
}

/** @internal Exported for adapter parity tests. */
export { resolveDashboardCharacterSummaryParts, formatCharacterSummaryFromCatalog }
