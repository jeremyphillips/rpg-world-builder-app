import type {
  Character,
  CharacterBuildCatalogIndex,
  ContentDisplayImagesByRole,
} from '@rpg/contracts'
import {
  characterBuilderValidationMessages,
  formatCharacterSummary,
  formatFieldMessage,
  resolvedDisplayNameName,
  resolveCharacterSummaryParts,
  resolveTraitDisplayName,
  type CharacterSummaryLabelLookup,
} from '@rpg/contracts'

import { formatContentReferenceLabel } from './format-content-reference-label'
import { resolveCharacterDisplayImagesByRoleForRecord } from './resolve-character-display-image'
import type { CharacterCardViewModel } from './character-display-types'

function createDashboardSummaryLabelLookup(
  catalogIndex: CharacterBuildCatalogIndex,
): CharacterSummaryLabelLookup {
  return {
    speciesName: (speciesId) =>
      catalogIndex.species.get(speciesId)?.name ?? formatContentReferenceLabel(speciesId),
    heritageName: (speciesId, heritageId) => {
      const species = catalogIndex.species.get(speciesId)
      const heritageOption = species?.heritage?.options.find((option) => option.id === heritageId)
      return heritageOption
        ? resolvedDisplayNameName(resolveTraitDisplayName(heritageOption))
        : formatContentReferenceLabel(heritageId)
    },
    className: (classId) =>
      catalogIndex.classes.get(classId)?.name ?? formatContentReferenceLabel(classId),
    subclassName: (subclassId) =>
      catalogIndex.subclasses.get(subclassId)?.name ??
      formatFieldMessage(characterBuilderValidationMessages.subclassUnavailable()),
  }
}

export function resolveDashboardCharacterSummaryParts(
  character: Pick<Character, 'classes' | 'species'>,
  catalogIndex: CharacterBuildCatalogIndex,
) {
  return resolveCharacterSummaryParts(character, createDashboardSummaryLabelLookup(catalogIndex))
}

export function formatCharacterSummaryFromCatalog(
  character: Pick<Character, 'classes' | 'species'>,
  catalogIndex: CharacterBuildCatalogIndex,
): string {
  return formatCharacterSummary(resolveDashboardCharacterSummaryParts(character, catalogIndex))
}

/** Card view model for roster and campaign list surfaces — PCs and NPC list rows share this base. */
export function buildCharacterCardViewModel(
  character: Pick<Character, 'id' | 'name' | 'classes' | 'species' | 'media'> & {
    displayImagesByRole?: ContentDisplayImagesByRole
    campaign?: { id: string; name: string; emblemUrl?: string }
  },
  catalogIndex: CharacterBuildCatalogIndex,
): CharacterCardViewModel {
  const displayImagesByRole =
    character.displayImagesByRole ?? resolveCharacterDisplayImagesByRoleForRecord(character)

  return {
    id: character.id,
    name: character.name,
    summary: formatCharacterSummaryFromCatalog(character, catalogIndex),
    ...(Object.keys(displayImagesByRole).length > 0 ? { displayImagesByRole } : {}),
    ...(character.campaign ? { campaign: character.campaign } : {}),
  }
}
