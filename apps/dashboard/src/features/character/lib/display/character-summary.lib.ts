import type {
  Character,
  CharacterBuildCatalogIndex,
  CharacterBuildContext,
  ContentDisplayImagesByRole,
  SpeciesHeritageOption,
} from '@rpg/contracts'
import {
  formatCharacterSummary,
  indexPlayableBuilderCatalog,
  resolvedDisplayNameName,
  resolveCharacterSummaryParts,
  resolveTraitDisplayName,
  type CharacterSummaryLabelLookup,
} from '@rpg/contracts'

import { formatContentReferenceLabel } from './format-content-reference-label'
import { resolveCharacterDisplayImagesByRoleForRecord } from './resolve-character-display-image'
import type { CharacterCardViewModel } from './character-display-types'

export type DashboardCharacterSummaryOptions = {
  /** When set, species, heritage, class, and subclass labels use the playable builder catalog. */
  context?: CharacterBuildContext
}

function resolveVerifiedSavedHeritageOption(
  speciesId: string,
  heritageId: string | undefined,
  catalogIndex: CharacterBuildCatalogIndex,
  context: CharacterBuildContext | undefined,
): SpeciesHeritageOption | undefined {
  if (!heritageId) return undefined

  const catalogSpecies = catalogIndex.species.get(speciesId)
  if (!catalogSpecies || catalogSpecies.heritage?.choose !== 1) return undefined

  if (!context) return undefined

  const playableSpecies = indexPlayableBuilderCatalog(context).species.get(speciesId)

  return playableSpecies?.heritage?.options?.find((option) => option.id === heritageId)
}

/** @internal Shared saved-sheet heritage verification for summaries and detail traits. */
export function resolveVerifiedSavedHeritageOptionForDisplay(
  speciesId: string,
  heritageId: string | undefined,
  catalogIndex: CharacterBuildCatalogIndex,
  context?: CharacterBuildContext,
): SpeciesHeritageOption | undefined {
  return resolveVerifiedSavedHeritageOption(speciesId, heritageId, catalogIndex, context)
}

function createDashboardSummaryLabelLookup(
  catalogIndex: CharacterBuildCatalogIndex,
  context: CharacterBuildContext | undefined,
): CharacterSummaryLabelLookup {
  const playable = context ? indexPlayableBuilderCatalog(context) : undefined

  const resolveSpecies = (speciesId: string) =>
    playable?.species.get(speciesId) ?? catalogIndex.species.get(speciesId)

  return {
    speciesName: (speciesId) => {
      const species = resolveSpecies(speciesId)
      return species?.name ?? formatContentReferenceLabel(speciesId)
    },
    heritageName: (speciesId, heritageId) => {
      const heritageOption = resolveVerifiedSavedHeritageOption(
        speciesId,
        heritageId,
        catalogIndex,
        context,
      )
      return heritageOption
        ? resolvedDisplayNameName(resolveTraitDisplayName(heritageOption))
        : undefined
    },
    className: (classId) => {
      const characterClass = playable?.classes.get(classId) ?? catalogIndex.classes.get(classId)
      return characterClass?.name ?? formatContentReferenceLabel(classId)
    },
    subclassName: (subclassId) => {
      if (!context) return undefined
      return playable?.subclasses.get(subclassId)?.name
    },
  }
}

export function resolveDashboardCharacterSummaryParts(
  character: Pick<Character, 'classes' | 'species'>,
  catalogIndex: CharacterBuildCatalogIndex,
  options: DashboardCharacterSummaryOptions = {},
) {
  return resolveCharacterSummaryParts(
    character,
    createDashboardSummaryLabelLookup(catalogIndex, options.context),
  )
}

export function formatCharacterSummaryFromCatalog(
  character: Pick<Character, 'classes' | 'species'>,
  catalogIndex: CharacterBuildCatalogIndex,
  options: DashboardCharacterSummaryOptions = {},
): string {
  return formatCharacterSummary(
    resolveDashboardCharacterSummaryParts(character, catalogIndex, options),
  )
}

/** Card view model for roster and campaign list surfaces — PCs and NPC list rows share this base. */
export function buildCharacterCardViewModel(
  character: Pick<Character, 'id' | 'name' | 'classes' | 'species' | 'media'> & {
    displayImagesByRole?: ContentDisplayImagesByRole
    campaign?: { id: string; name: string; emblemUrl?: string }
  },
  catalogIndex: CharacterBuildCatalogIndex,
  options: DashboardCharacterSummaryOptions = {},
): CharacterCardViewModel {
  const displayImagesByRole =
    character.displayImagesByRole ?? resolveCharacterDisplayImagesByRoleForRecord(character)

  return {
    id: character.id,
    name: character.name,
    summary: formatCharacterSummaryFromCatalog(character, catalogIndex, options),
    ...(Object.keys(displayImagesByRole).length > 0 ? { displayImagesByRole } : {}),
    ...(character.campaign ? { campaign: character.campaign } : {}),
  }
}
