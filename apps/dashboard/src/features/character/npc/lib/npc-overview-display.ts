import type { NpcListCharacterSummary } from '@rpg/contracts'
import {
  characterBuilderValidationMessages,
  formatCharacterClassSegment,
  formatFieldMessage,
  type CharacterBuildCatalogIndex,
} from '@rpg/contracts'

import { formatContentReferenceLabel } from '../../lib/display/format-content-reference-label'

export function resolveNpcOverviewClassName(
  character: Pick<NpcListCharacterSummary, 'classes'>,
  catalogIndex: CharacterBuildCatalogIndex,
): string {
  const entry = character.classes[0]
  if (!entry) return '—'

  const className =
    catalogIndex.classes.get(entry.classId)?.name ?? formatContentReferenceLabel(entry.classId)
  const subclassName = entry.subclassId
    ? (catalogIndex.subclasses.get(entry.subclassId)?.name ??
      formatFieldMessage(characterBuilderValidationMessages.subclassUnavailable()))
    : undefined

  return formatCharacterClassSegment(
    { name: className, level: entry.level, ...(subclassName ? { subclassName } : {}) },
    { includeLevel: false },
  )
}

export function resolveNpcOverviewSpeciesName(
  character: Pick<NpcListCharacterSummary, 'species'>,
  catalogIndex: CharacterBuildCatalogIndex,
): string {
  return (
    catalogIndex.species.get(character.species.id)?.name ??
    formatContentReferenceLabel(character.species.id)
  )
}
