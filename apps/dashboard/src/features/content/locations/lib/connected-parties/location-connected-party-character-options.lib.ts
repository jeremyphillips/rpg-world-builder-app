import type {
  CampaignCharacterListItem,
  CampaignNpcListItem,
  CharacterBuildCatalogIndex,
  CharacterBuildContext,
} from '@rpg/contracts'

import {
  buildCharacterCardViewModel,
  type CharacterPickerOption,
  type DashboardCharacterSummaryOptions,
} from '@/features/character'
import { comparePickerName } from '@/lib/catalog-picker/compare-picker-name'

export type { CharacterPickerOption }

/** Connected-party slotting alias — same transport shape as generic character picker options. */
export type LocationConnectedPartyCharacterOption = CharacterPickerOption

/** Merges open campaign PCs and NPCs into a sorted lookup for connected-party rows. */
export function buildLocationConnectedPartyCharactersById(
  campaignCharacters: readonly Pick<CampaignCharacterListItem, 'character'>[],
  npcs: readonly Pick<CampaignNpcListItem, 'character'>[],
  catalogIndex: CharacterBuildCatalogIndex | null | undefined,
  summaryOptions: DashboardCharacterSummaryOptions & {
    context?: CharacterBuildContext
  } = {},
): Map<string, LocationConnectedPartyCharacterOption> {
  const entries: LocationConnectedPartyCharacterOption[] = [
    ...campaignCharacters.map(({ character }) => ({
      id: character.id,
      name: character.name,
      summary: character.summary,
      characterType: 'pc' as const,
      classIds: character.classIds ?? [],
      ...(character.speciesId !== undefined ? { speciesId: character.speciesId } : {}),
    })),
    ...npcs.map(({ character }) => ({
      id: character.id,
      name: character.name,
      summary: catalogIndex
        ? buildCharacterCardViewModel(character, catalogIndex, summaryOptions).summary
        : '',
      characterType: 'npc' as const,
      classIds: character.classes.map((entry) => entry.classId),
      speciesId: character.species.id,
    })),
  ].toSorted(comparePickerName)

  return new Map(entries.map((entry) => [entry.id, entry]))
}

export {
  buildCharacterPickerOptionEntitySummary as buildConnectedPartyCharacterEntitySummary,
  buildCharacterPickerOptionSearchText as buildConnectedPartyCharacterPickerSearchText,
} from '@/features/character'
