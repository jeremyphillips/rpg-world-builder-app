import type { CharacterBuildCatalogIndex } from '../../context'
import type { CharacterBuilderDraft } from '../../draft/draft'
import type { ActiveGrantOccurrence } from '../grants/collect-active-character-grants'
import { activeGrantOccurrenceStoresFeatPick } from '../grants/feat-selection-choice-set-id'
import { resolveFeatContentId, sortFeatGrantOccurrences } from './feat-grant-eligibility'
import { resolveFeatSelectionChoiceSetId } from '../grants/feat-selection-choice-set-id'

export type OrderedFeatPick = {
  occurrenceKey: string
  featId: string
  occurrence: ActiveGrantOccurrence
}

/** Resolved feat picks in deterministic acquisition order for effects and eligibility. */
export function resolveOrderedFeatPicks(
  draft: CharacterBuilderDraft,
  catalogIndex: CharacterBuildCatalogIndex,
  featOccurrences: readonly ActiveGrantOccurrence[],
): OrderedFeatPick[] {
  return sortFeatGrantOccurrences(
    featOccurrences.filter((row) => activeGrantOccurrenceStoresFeatPick(draft, row)),
    catalogIndex,
  ).flatMap((occurrence) => {
    const choiceSetId = resolveFeatSelectionChoiceSetId(draft, occurrence, catalogIndex)
    if (!choiceSetId) return []
    const featId = (draft.choiceSelections[choiceSetId] ?? [])
      .map((id) => resolveFeatContentId(id, catalogIndex))
      .find((id): id is string => id !== undefined)
    if (!featId) return []
    return [{ occurrenceKey: occurrence.key, featId, occurrence }]
  })
}
