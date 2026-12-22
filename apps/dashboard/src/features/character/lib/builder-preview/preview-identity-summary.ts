import {
  characterBuilderValidationMessages,
  formatFieldMessage,
  getAlignmentLabel,
  formatCharacterSummary,
  resolveBuilderCharacterSummaryParts,
  type CharacterBuildCatalogIndex,
  type CharacterBuilderDraft,
  type CharacterBuildContext,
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
import { resolveCatalogEntryName } from './review-step-display'

export const PREVIEW_UNNAMED_CHARACTER = 'Unnamed character'
function catalogEntries<T extends { id: string; name: string }>(
  map: ReadonlyMap<string, T>,
): readonly T[] {
  return [...map.values()]
}

function createBuilderSummaryLabelLookup(
  draft: CharacterBuilderDraft,
  catalogIndex: CharacterBuildCatalogIndex,
  context?: CharacterBuildContext,
): Parameters<typeof resolveBuilderCharacterSummaryParts>[1] {
  return {
    speciesName: (speciesId) =>
      resolveCatalogEntryName(catalogEntries(catalogIndex.species), speciesId),
    heritageName: (speciesId, heritageId) => {
      const species = catalogIndex.species.get(speciesId)
      const heritageOption = species?.heritage?.options.find((option) => option.id === heritageId)

      if (
        !species ||
        !heritageOption ||
        resolveSelectedHeritageOptionId(draft, species, context) !== heritageId
      )
        return undefined
      return resolvedDisplayNameName(resolveTraitDisplayName(heritageOption))
    },
    className: (classId) => resolveCatalogEntryName(catalogEntries(catalogIndex.classes), classId),
    subclassName: (subclassId) =>
      catalogIndex.subclasses.get(subclassId)?.name ??
      formatFieldMessage(characterBuilderValidationMessages.subclassUnavailable()),
  }
}

export function getPreviewIdentityName(draft: CharacterBuilderDraft): string {
  const name = draft.identity.name?.trim()
  return name || PREVIEW_UNNAMED_CHARACTER
}

export function getPreviewLevelClassLine(
  draft: CharacterBuilderDraft,
  catalogIndex: CharacterBuildCatalogIndex,
): string {
  const level = draft.class.level

  if (!draft.class.classId) {
    return joinInlineMetadata([`Level ${level}`, PREVIEW_RAIL_EMPTY_TEXT])
  }

  const parts = resolveBuilderCharacterSummaryParts(
    draft,
    createBuilderSummaryLabelLookup(draft, catalogIndex),
  )

  return formatCharacterSummary({ classes: parts.classes })
}

export function getPreviewSpeciesLine(
  draft: CharacterBuilderDraft,
  catalogIndex: CharacterBuildCatalogIndex,
  context?: CharacterBuildContext,
): string {
  if (!draft.species.speciesId) {
    return PREVIEW_RAIL_EMPTY_TEXT
  }

  const parts = resolveBuilderCharacterSummaryParts(
    draft,
    createBuilderSummaryLabelLookup(draft, catalogIndex, context),
  )

  if (!parts.species) {
    return PREVIEW_RAIL_EMPTY_TEXT
  }

  return formatCharacterSummary({ species: parts.species, classes: [] })
}

export function getPreviewAlignmentLine(draft: CharacterBuilderDraft): string {
  const alignment = draft.identity.alignment
  return alignment ? getAlignmentLabel(alignment) : PREVIEW_RAIL_EMPTY_TEXT
}

/** Canonical roster/card summary for a partial builder draft (species + class/level). */
export function formatBuilderDraftCharacterSummary(
  draft: CharacterBuilderDraft,
  catalogIndex: CharacterBuildCatalogIndex,
): string {
  return formatCharacterSummary(
    resolveBuilderCharacterSummaryParts(
      draft,
      createBuilderSummaryLabelLookup(draft, catalogIndex),
    ),
  )
}

/** @internal Exported for adapter parity tests. */
export function resolveBuilderPreviewSummaryParts(
  draft: CharacterBuilderDraft,
  catalogIndex: CharacterBuildCatalogIndex,
) {
  return resolveBuilderCharacterSummaryParts(
    draft,
    createBuilderSummaryLabelLookup(draft, catalogIndex),
  )
}

/** @internal Exported for adapter parity tests. */
export { resolveDashboardCharacterSummaryParts, formatCharacterSummaryFromCatalog }
