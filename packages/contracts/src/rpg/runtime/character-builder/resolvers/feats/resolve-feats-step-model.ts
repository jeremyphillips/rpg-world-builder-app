import { ABILITY_SCORE_IMPROVEMENT_FEAT_ID } from '../../../../content/classes/class-asi-defaults'
import { getContentTypeTerm } from '../../../../primitives/content/content-type-terms'
import { getFeatCategoryLabel } from '../../../../vocab/feat'
import type { ChoiceSet } from '../../choice-set'
import type { CharacterBuildContext } from '../../context'
import { indexCharacterBuildCatalog } from '../../context'
import type { CharacterBuilderDraft } from '../../draft/draft'
import { getChoiceSetStepId } from '../../steps'
import { formatChoiceSetProvenanceParentContext } from '../../../character/sheet/format-selection-source-label'
import {
  collectActiveCharacterGrants,
  type ActiveGrantOccurrence,
} from '../grants/collect-active-character-grants'
import { resolveFeatContentId, sortFeatGrantOccurrences } from './feat-grant-eligibility'
import { resolveFeatSelectionChoiceSetId } from '../grants/feat-selection-choice-set-id'
import {
  isExclusiveBranchDecisionComplete,
  isFeatGrantOccurrenceComplete,
} from './resolve-feat-pick-configuration-complete'
import { formatFeatsStepAggregateLabel } from './format-feats-step-copy'
import { choiceSetStatusById, resolveChoiceSetStatuses } from '../../resolution/choice-set-status'

export type FeatsStepGroupId = 'origin' | 'fighting-style' | 'general' | 'epic-boon'

export type FeatsStepExclusiveBranchOption = {
  optionId: string
  label: string
}

export type FeatsStepChildTaskLink = {
  stepId: 'spells' | 'proficiencies'
  label: string
  remainingCount: number
}

export type FeatsStepOccurrenceRow = {
  occurrenceKey: string
  heading: string
  sourceLine: string
  accessibleName: string
  required: boolean
  complete: boolean
  choiceSetId?: string
  selectedFeatId?: string
  selectedFeatLabel?: string
  configurationSummary?: string
  isAsiOpportunity: boolean
  exclusiveBranchOptions?: readonly FeatsStepExclusiveBranchOption[]
  selectedBranchOptionId?: string
  childTaskLinks: readonly FeatsStepChildTaskLink[]
}

export type FeatsStepGroup = {
  id: FeatsStepGroupId
  heading: string
  rows: FeatsStepOccurrenceRow[]
  selectedCount: number
  totalCount: number
  aggregateLabel: string
}

export type FeatsStepModel = {
  groups: FeatsStepGroup[]
  totalSelectedCount: number
  totalRequiredCount: number
  aggregateLabel: string
}

export type ResolveFeatsStepModelArgs = {
  draft: CharacterBuilderDraft
  context: CharacterBuildContext
  choiceSets: readonly ChoiceSet[]
}

function groupIdForOccurrence(occurrence: ActiveGrantOccurrence): FeatsStepGroupId {
  if (occurrence.grant.kind === 'exclusiveGrantChoice') return 'fighting-style'
  if (occurrence.grant.kind !== 'featChoice') return 'general'
  switch (occurrence.grant.category) {
    case 'origin':
      return 'origin'
    case 'fighting-style':
      return 'fighting-style'
    case 'epic-boon':
      return 'epic-boon'
    default:
      return 'general'
  }
}

function resolveRowHeading(occurrence: ActiveGrantOccurrence): string {
  if (occurrence.grant.kind === 'exclusiveGrantChoice') return 'Fighting Style'
  if (occurrence.grant.kind !== 'featChoice') return getContentTypeTerm('feats').label
  return getFeatCategoryLabel(occurrence.grant.category)
}

function isAsiOpportunity(occurrence: ActiveGrantOccurrence): boolean {
  if (occurrence.grant.kind !== 'featChoice') return false
  return (
    occurrence.grant.allowAnyQualifying === true &&
    occurrence.grant.recommendedFeatIds?.includes(ABILITY_SCORE_IMPROVEMENT_FEAT_ID) === true
  )
}

function resolveConfigurationSummary(
  draft: CharacterBuilderDraft,
  occurrenceKey: string,
  featId: string | undefined,
  catalogIndex: ReturnType<typeof indexCharacterBuildCatalog>,
): string | undefined {
  const configuration = draft.featConfigurations?.[occurrenceKey]
  if (!featId) return undefined
  const feat = catalogIndex.featsById.get(featId)
  if (configuration?.kind === 'magicInitiate') {
    return `${configuration.list} list / ${configuration.castingAbility}`
  }
  if (configuration?.kind === 'abilityScoreImprovement') {
    const abilities = configuration.abilities.join(', ')
    return configuration.mode === 'plus2' ? `${abilities} +2` : `${abilities} +1`
  }
  if (configuration?.kind === 'grappler') {
    return configuration.ability
  }
  if (configuration?.kind === 'epicBoon') {
    return configuration.ability
  }
  if (feat?.creation?.kind === 'skilled') {
    return undefined
  }
  return undefined
}

function sumRemainingForStep(
  draft: CharacterBuilderDraft,
  choiceSets: readonly ChoiceSet[],
  stepId: FeatsStepChildTaskLink['stepId'],
): number {
  const scoped = choiceSets.filter((choiceSet) => getChoiceSetStepId(choiceSet) === stepId)
  const statuses = choiceSetStatusById(resolveChoiceSetStatuses(scoped, draft.choiceSelections))
  return scoped.reduce(
    (total, choiceSet) => total + (statuses.get(choiceSet.id)?.remainingCount ?? 0),
    0,
  )
}

function resolveChildTaskLinks(
  draft: CharacterBuilderDraft,
  choiceSets: readonly ChoiceSet[],
  featId: string | undefined,
  catalogIndex: ReturnType<typeof indexCharacterBuildCatalog>,
): FeatsStepChildTaskLink[] {
  if (!featId) return []
  const feat = catalogIndex.featsById.get(featId)
  if (!feat?.creation) return []
  if (feat.creation.kind === 'skilled') {
    const remainingCount = sumRemainingForStep(draft, choiceSets, 'proficiencies')
    if (remainingCount <= 0) return []
    return [
      {
        stepId: 'proficiencies',
        label: 'Open Proficiencies',
        remainingCount,
      },
    ]
  }
  if (feat.creation.kind === 'magicInitiate') {
    const remainingCount = sumRemainingForStep(draft, choiceSets, 'spells')
    if (remainingCount <= 0) return []
    return [
      {
        stepId: 'spells',
        label: 'Open Spells',
        remainingCount,
      },
    ]
  }
  return []
}

function resolveExclusiveBranchOptions(
  occurrence: ActiveGrantOccurrence,
): readonly FeatsStepExclusiveBranchOption[] | undefined {
  if (occurrence.grant.kind !== 'exclusiveGrantChoice') return undefined
  const branchLabels: Record<string, string> = {
    'blessed-warrior': 'Blessed Warrior',
    'druidic-warrior': 'Druidic Warrior',
  }
  return occurrence.grant.options.map((option) => ({
    optionId: option.id,
    label:
      option.kind === 'featChoice'
        ? 'Choose Fighting Style feat'
        : (branchLabels[option.id] ?? option.id),
  }))
}

export function resolveFeatsStepModel({
  draft,
  context,
  choiceSets,
}: ResolveFeatsStepModelArgs): FeatsStepModel {
  const catalogIndex = indexCharacterBuildCatalog(context.catalog)
  const characterClass = draft.class.classId
    ? catalogIndex.classes.get(draft.class.classId)
    : undefined
  const cohort = collectActiveCharacterGrants({
    draft,
    catalogIndex,
    characterClass,
    buildContext: context,
  })
  const featOccurrences = sortFeatGrantOccurrences(
    cohort.filter(
      (row) => row.grant.kind === 'featChoice' || row.grant.kind === 'exclusiveGrantChoice',
    ),
    catalogIndex,
  )

  const choiceSetsById = new Map(
    choiceSets
      .filter((choiceSet) => getChoiceSetStepId(choiceSet) === 'feats')
      .map((row) => [row.id, row]),
  )

  const groups = new Map<FeatsStepGroupId, FeatsStepOccurrenceRow[]>()

  for (const occurrence of featOccurrences) {
    const groupId = groupIdForOccurrence(occurrence)
    const choiceSetId = resolveFeatSelectionChoiceSetId(draft, occurrence, catalogIndex)
    const choiceSet = choiceSetId ? choiceSetsById.get(choiceSetId) : undefined
    const provenance = choiceSet?.provenance
    const sourceLine =
      (provenance && formatChoiceSetProvenanceParentContext(provenance)) ||
      provenance?.ownerLabel ||
      ''
    const heading = resolveRowHeading(occurrence)
    const complete = isFeatGrantOccurrenceComplete(draft, catalogIndex, occurrence)
    const selectedIds = choiceSetId ? (draft.choiceSelections[choiceSetId] ?? []) : []
    const selectedFeatId = selectedIds[0]
      ? resolveFeatContentId(selectedIds[0], catalogIndex)
      : undefined
    const selectedFeatLabel = selectedFeatId
      ? catalogIndex.featsById.get(selectedFeatId)?.name
      : undefined
    const branchConfiguration = draft.featConfigurations?.[occurrence.key]
    const selectedBranchOptionId =
      branchConfiguration?.kind === 'exclusiveBranch' ? branchConfiguration.optionId : undefined

    const row: FeatsStepOccurrenceRow = {
      occurrenceKey: occurrence.key,
      heading,
      sourceLine,
      accessibleName: `${heading}, ${sourceLine}, level ${occurrence.unlockLevel}`,
      required: true,
      complete,
      choiceSetId,
      selectedFeatId,
      selectedFeatLabel,
      configurationSummary: resolveConfigurationSummary(
        draft,
        occurrence.key,
        selectedFeatId,
        catalogIndex,
      ),
      isAsiOpportunity: isAsiOpportunity(occurrence),
      exclusiveBranchOptions:
        occurrence.grant.kind === 'exclusiveGrantChoice' &&
        !isExclusiveBranchDecisionComplete(draft, occurrence)
          ? resolveExclusiveBranchOptions(occurrence)
          : undefined,
      selectedBranchOptionId,
      childTaskLinks: resolveChildTaskLinks(draft, choiceSets, selectedFeatId, catalogIndex),
    }

    const bucket = groups.get(groupId) ?? []
    bucket.push(row)
    groups.set(groupId, bucket)
  }

  const groupOrder: FeatsStepGroupId[] = ['origin', 'fighting-style', 'general', 'epic-boon']
  const resolvedGroups: FeatsStepGroup[] = groupOrder
    .filter((id) => (groups.get(id)?.length ?? 0) > 0)
    .map((id) => {
      const rows = groups.get(id) ?? []
      const selectedCount = rows.filter((row) => row.complete).length
      const totalCount = rows.length
      return {
        id,
        heading: id === 'general' ? 'Ability Score Improvement' : getFeatCategoryLabel(id),
        rows,
        selectedCount,
        totalCount,
        aggregateLabel: formatFeatsStepAggregateLabel(selectedCount, totalCount),
      }
    })

  const totalSelectedCount = resolvedGroups.reduce((sum, group) => sum + group.selectedCount, 0)
  const totalRequiredCount = resolvedGroups.reduce((sum, group) => sum + group.totalCount, 0)

  return {
    groups: resolvedGroups,
    totalSelectedCount,
    totalRequiredCount,
    aggregateLabel: formatFeatsStepAggregateLabel(totalSelectedCount, totalRequiredCount),
  }
}
