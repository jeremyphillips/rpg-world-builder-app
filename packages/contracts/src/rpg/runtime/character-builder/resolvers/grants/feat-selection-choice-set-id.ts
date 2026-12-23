import { buildChoiceSetId } from '../../choice-set'
import type { CharacterBuildCatalogIndex } from '../../context'
import type { CharacterBuilderDraft } from '../../draft/draft'
import type { ActiveGrantOccurrence } from './collect-active-character-grants'
import {
  choiceSetContextForActiveOccurrence,
  slotForActiveGrantOccurrence,
} from './active-grant-choice-set-context'

/** Whether this occurrence can store a feat id in `draft.choiceSelections`. */
export function activeGrantOccurrenceStoresFeatPick(
  draft: CharacterBuilderDraft,
  occurrence: ActiveGrantOccurrence,
): boolean {
  if (occurrence.grant.kind === 'featChoice') return true
  if (occurrence.grant.kind !== 'exclusiveGrantChoice') return false

  const configuration = draft.featConfigurations?.[occurrence.key]
  if (configuration?.kind !== 'exclusiveBranch') return false

  const selected = occurrence.grant.options.find((option) => option.id === configuration.optionId)
  return selected?.kind === 'featChoice'
}

/**
 * ChoiceSet id where a feat pick for this grant occurrence is stored, including
 * exclusive-branch feat options (`…:option:<optionId>` slots).
 */
export function resolveFeatSelectionChoiceSetId(
  draft: CharacterBuilderDraft,
  occurrence: ActiveGrantOccurrence,
  catalogIndex: CharacterBuildCatalogIndex,
): string | undefined {
  if (!activeGrantOccurrenceStoresFeatPick(draft, occurrence)) return undefined

  if (occurrence.grant.kind === 'featChoice') {
    const ctx = choiceSetContextForActiveOccurrence(occurrence, catalogIndex)
    return buildChoiceSetId(ctx.sourceType, ctx.sourceId, ctx.slot)
  }

  const configuration = draft.featConfigurations?.[occurrence.key]
  if (
    configuration?.kind !== 'exclusiveBranch' ||
    occurrence.grant.kind !== 'exclusiveGrantChoice'
  ) {
    return undefined
  }

  const branchSlot = `${slotForActiveGrantOccurrence(occurrence)}:option:${configuration.optionId}`
  const ctx = choiceSetContextForActiveOccurrence(occurrence, catalogIndex, branchSlot)
  return buildChoiceSetId(ctx.sourceType, ctx.sourceId, ctx.slot)
}
