import type { ChoiceSet, ChoiceType } from '../choice-set'
import { resolveChoiceSetCompletion } from '../choice-set'
import { uniqueEligibleOptionIds } from '../resolve-choice-set-availability'
import type { CharacterBuilderDraft } from '../draft/draft'

export type ChoiceSetCompletionMode = 'optional' | 'strict' | 'pool_relaxed'

export type ChoiceSetRelaxedBecause = 'empty_pool' | 'short_pool'

export type ChoiceSetStatus = {
  choiceSetId: string
  completion: ChoiceSetCompletionMode
  eligibleIds: readonly string[]
  validSelectedIds: readonly string[]
  duplicateIds: readonly string[]
  staleIds: readonly string[]
  overLimit: boolean
  authoredMin: number
  effectiveMin: number
  remainingCount: number
  quotaMet: boolean
  blocking: boolean
  relaxedBecause?: ChoiceSetRelaxedBecause
}

function partitionSelections(
  choiceSet: ChoiceSet,
  selectedIds: readonly string[],
): Pick<
  ChoiceSetStatus,
  'eligibleIds' | 'validSelectedIds' | 'duplicateIds' | 'staleIds' | 'overLimit'
> {
  const eligibleIds = uniqueEligibleOptionIds(choiceSet)
  const eligibleSet = new Set(eligibleIds)
  const seen = new Set<string>()
  const validSelectedIds: string[] = []
  const duplicateIds: string[] = []
  const staleIds: string[] = []

  for (const optionId of selectedIds) {
    if (!eligibleSet.has(optionId)) {
      staleIds.push(optionId)
      continue
    }
    if (seen.has(optionId)) {
      duplicateIds.push(optionId)
      continue
    }
    seen.add(optionId)
    validSelectedIds.push(optionId)
  }

  return {
    eligibleIds,
    validSelectedIds,
    duplicateIds,
    staleIds,
    overLimit: selectedIds.length > choiceSet.max,
  }
}

function resolveEffectiveMin(
  choiceSet: ChoiceSet,
  eligibleCount: number,
): { effectiveMin: number; relaxedBecause?: ChoiceSetRelaxedBecause } {
  const authoredMin = choiceSet.min
  const completion = resolveChoiceSetCompletion(choiceSet)

  if (completion === 'optional') {
    return { effectiveMin: 0 }
  }

  if (completion === 'strict') {
    return { effectiveMin: authoredMin }
  }

  if (eligibleCount === 0) {
    return { effectiveMin: 0, relaxedBecause: 'empty_pool' }
  }

  if (eligibleCount < authoredMin) {
    return { effectiveMin: eligibleCount, relaxedBecause: 'short_pool' }
  }

  return { effectiveMin: authoredMin }
}

/** Derives blocking and quota facts for one ChoiceSet and its stored selections. */
export function resolveChoiceSetStatus(
  choiceSet: ChoiceSet,
  selectedIds: readonly string[],
): ChoiceSetStatus {
  const completion = resolveChoiceSetCompletion(choiceSet)
  const partitioned = partitionSelections(choiceSet, selectedIds)
  const { effectiveMin, relaxedBecause } = resolveEffectiveMin(
    choiceSet,
    partitioned.eligibleIds.length,
  )
  const validCount = partitioned.validSelectedIds.length
  const quotaMet =
    !partitioned.overLimit &&
    partitioned.staleIds.length === 0 &&
    partitioned.duplicateIds.length === 0 &&
    validCount >= effectiveMin
  const remainingCount = completion === 'optional' ? 0 : Math.max(0, effectiveMin - validCount)
  const blocking =
    partitioned.overLimit ||
    partitioned.staleIds.length > 0 ||
    partitioned.duplicateIds.length > 0 ||
    (completion !== 'optional' && validCount < effectiveMin)

  return {
    choiceSetId: choiceSet.id,
    completion,
    ...partitioned,
    authoredMin: choiceSet.min,
    effectiveMin,
    remainingCount,
    quotaMet,
    blocking,
    relaxedBecause,
  }
}

export function resolveChoiceSetStatuses(
  choiceSets: readonly ChoiceSet[],
  selectionMap: Readonly<Record<string, string[] | readonly string[]>>,
): ChoiceSetStatus[] {
  return choiceSets.map((choiceSet) =>
    resolveChoiceSetStatus(choiceSet, selectionMap[choiceSet.id] ?? []),
  )
}

export function choiceSetStatusById(
  statuses: readonly ChoiceSetStatus[],
): ReadonlyMap<string, ChoiceSetStatus> {
  return new Map(statuses.map((status) => [status.choiceSetId, status]))
}

export function areChoiceSetsBlocking(
  choiceSets: readonly ChoiceSet[],
  statuses: readonly ChoiceSetStatus[],
): boolean {
  const statusMap = choiceSetStatusById(statuses)
  return choiceSets.some((choiceSet) => {
    if (!choiceSet.required) return false
    const status = statusMap.get(choiceSet.id)
    return status?.blocking ?? true
  })
}

/** Slots remaining before the authored `max` is reached (optional pick capacity). */
export function choiceSetRemainingSelectionCapacity(
  choiceSet: Pick<ChoiceSet, 'max'>,
  status: Pick<ChoiceSetStatus, 'validSelectedIds'>,
): number {
  return Math.max(0, choiceSet.max - status.validSelectedIds.length)
}

/** Sum quota `remainingCount` for required sets that pass the optional filter. */
export function sumRequiredChoiceSetRemainingCounts(
  choiceSets: readonly ChoiceSet[],
  statuses: readonly ChoiceSetStatus[],
  filter: (choiceSet: ChoiceSet) => boolean = () => true,
): number {
  const statusMap = choiceSetStatusById(statuses)
  return choiceSets.reduce((total, choiceSet) => {
    if (!choiceSet.required || !filter(choiceSet)) return total
    return total + (statusMap.get(choiceSet.id)?.remainingCount ?? 0)
  }, 0)
}

export function sumRequiredChoiceSetRemainingCountsForType(
  choiceSets: readonly ChoiceSet[],
  statuses: readonly ChoiceSetStatus[],
  choiceType: ChoiceType,
): number {
  return sumRequiredChoiceSetRemainingCounts(
    choiceSets,
    statuses,
    (choiceSet) => choiceSet.choiceType === choiceType,
  )
}

export function areRequiredChoiceSetsBlocking(
  choiceSets: readonly ChoiceSet[],
  statuses: readonly ChoiceSetStatus[],
  filter: (choiceSet: ChoiceSet) => boolean = () => true,
): boolean {
  const filtered = choiceSets.filter((choiceSet) => choiceSet.required && filter(choiceSet))
  return areChoiceSetsBlocking(filtered, statuses)
}

export function dedupeAndDropStaleSelections(
  draft: CharacterBuilderDraft,
  choiceSets: readonly ChoiceSet[],
): CharacterBuilderDraft {
  const choiceSetsById = new Map(choiceSets.map((choiceSet) => [choiceSet.id, choiceSet]))
  let changed = false
  const nextSelections: CharacterBuilderDraft['choiceSelections'] = { ...draft.choiceSelections }

  for (const [choiceSetId, selectedIds] of Object.entries(nextSelections)) {
    const choiceSet = choiceSetsById.get(choiceSetId)
    if (!choiceSet) continue
    const { validSelectedIds, staleIds, duplicateIds } = resolveChoiceSetStatus(
      choiceSet,
      selectedIds,
    )
    if (
      staleIds.length === 0 &&
      duplicateIds.length === 0 &&
      validSelectedIds.length === selectedIds.length
    ) {
      continue
    }
    changed = true
    if (validSelectedIds.length === 0) delete nextSelections[choiceSetId]
    else nextSelections[choiceSetId] = [...validSelectedIds]
  }

  if (!changed) return draft
  return { ...draft, choiceSelections: nextSelections }
}
