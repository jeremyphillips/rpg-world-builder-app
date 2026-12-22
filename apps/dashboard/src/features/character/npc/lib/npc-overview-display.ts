import type { CharacterBuildCatalogIndex, NpcListCharacterSummary } from '@rpg/contracts'
import { formatCharacterClassSegment, indexPlayableBuilderCatalog } from '@rpg/contracts'

import {
  type DashboardCharacterSummaryOptions,
  resolveDashboardCharacterSummaryParts,
} from '../../lib/display/character-summary.lib'
import { formatContentReferenceLabel } from '../../lib/display/format-content-reference-label'

export type NpcOverviewDisplayOptions = DashboardCharacterSummaryOptions

export function resolveNpcOverviewClassName(
  character: Pick<NpcListCharacterSummary, 'classes'>,
  catalogIndex: CharacterBuildCatalogIndex,
  options: NpcOverviewDisplayOptions = {},
): string {
  const entry = character.classes[0]
  if (!entry) return '—'

  const parts = resolveDashboardCharacterSummaryParts(
    { classes: [entry], species: { id: '' } },
    catalogIndex,
    options,
  )
  const classPart = parts.classes[0]
  if (!classPart) {
    return formatContentReferenceLabel(entry.classId)
  }

  return formatCharacterClassSegment(classPart, { includeLevel: false })
}

export function resolveNpcOverviewSpeciesName(
  character: Pick<NpcListCharacterSummary, 'species'>,
  catalogIndex: CharacterBuildCatalogIndex,
  options: NpcOverviewDisplayOptions = {},
): string {
  const playable = options.context ? indexPlayableBuilderCatalog(options.context) : undefined
  const species =
    playable?.species.get(character.species.id) ?? catalogIndex.species.get(character.species.id)

  return species?.name ?? formatContentReferenceLabel(character.species.id)
}
