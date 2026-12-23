import type { Feat } from '../../../content/feat'
import type { CharacterBuildContext } from '../context'
import { indexCharacterBuildCatalog } from '../context'
import type { CharacterBuilderDraft } from './draft'
import type { FeatPickConfiguration } from './feat-pick-configuration'
import {
  collectActiveCharacterGrants,
  type ActiveGrantOccurrence,
} from '../resolvers/grants/collect-active-character-grants'
import { resolveFeatContentId } from '../resolvers/feats/feat-grant-eligibility'
import { resolveFeatSelectionChoiceSetId } from '../resolvers/grants/feat-selection-choice-set-id'

function withChoiceSetSelections(
  draft: CharacterBuilderDraft,
  choiceSetId: string,
  selection: readonly string[],
): CharacterBuilderDraft['choiceSelections'] {
  const next = { ...draft.choiceSelections }
  if (selection.length === 0) {
    delete next[choiceSetId]
  } else {
    next[choiceSetId] = [...selection]
  }
  return next
}

function findFeatOccurrence(
  draft: CharacterBuilderDraft,
  context: CharacterBuildContext,
  occurrenceKey: string,
): ActiveGrantOccurrence | undefined {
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
  return cohort.find((row) => row.key === occurrenceKey)
}

function configurationAfterFeatSelection(
  feat: Feat | undefined,
): FeatPickConfiguration | undefined {
  if (!feat?.creation) {
    return feat ? { kind: 'simple' } : undefined
  }
  switch (feat.creation.kind) {
    case 'skilled':
      return { kind: 'simple' }
    case 'abilityScoreImprovement':
    case 'magicInitiate':
    case 'grappler':
    case 'epicBoon':
      return undefined
    default: {
      const _exhaustive: never = feat.creation
      return _exhaustive
    }
  }
}

function withFeatConfigurations(
  draft: CharacterBuilderDraft,
  occurrenceKey: string,
  configuration: FeatPickConfiguration | undefined,
): CharacterBuilderDraft {
  const next = { ...(draft.featConfigurations ?? {}) }
  if (configuration === undefined) {
    delete next[occurrenceKey]
  } else {
    next[occurrenceKey] = configuration
  }
  return {
    ...draft,
    featConfigurations: Object.keys(next).length > 0 ? next : undefined,
  }
}

export function applySetFeatSelectionEdit(
  draft: CharacterBuilderDraft,
  context: CharacterBuildContext,
  occurrenceKey: string,
  featId: string | undefined,
): CharacterBuilderDraft {
  const occurrence = findFeatOccurrence(draft, context, occurrenceKey)
  if (!occurrence) return draft

  const catalogIndex = indexCharacterBuildCatalog(context.catalog)
  const choiceSetId = resolveFeatSelectionChoiceSetId(draft, occurrence, catalogIndex)
  if (!choiceSetId) return draft

  const currentIds = draft.choiceSelections[choiceSetId] ?? []
  const nextIds = featId ? [featId] : []
  if (
    currentIds.length === nextIds.length &&
    currentIds.every((id, index) => id === nextIds[index])
  ) {
    return draft
  }

  const canonicalId = featId ? resolveFeatContentId(featId, catalogIndex) : undefined
  const feat = canonicalId ? catalogIndex.featsById.get(canonicalId) : undefined
  const selectionId = canonicalId ?? featId

  let nextDraft = {
    ...draft,
    choiceSelections: withChoiceSetSelections(draft, choiceSetId, selectionId ? [selectionId] : []),
  }
  nextDraft = withFeatConfigurations(
    nextDraft,
    occurrenceKey,
    configurationAfterFeatSelection(feat),
  )
  return nextDraft
}

export function applySetFeatConfigurationEdit(
  draft: CharacterBuilderDraft,
  occurrenceKey: string,
  configuration: FeatPickConfiguration | undefined,
): CharacterBuilderDraft {
  const current = draft.featConfigurations?.[occurrenceKey]
  if (current === configuration) return draft
  if (
    current !== undefined &&
    configuration !== undefined &&
    JSON.stringify(current) === JSON.stringify(configuration)
  ) {
    return draft
  }
  return withFeatConfigurations(draft, occurrenceKey, configuration)
}

export function applySetAbilityScoresEdit(
  draft: CharacterBuilderDraft,
  scores: Partial<Record<string, number>>,
): CharacterBuilderDraft {
  const currentScores = draft.abilities.scores ?? {}
  let changed = false
  const nextScores = { ...currentScores }
  for (const [ability, score] of Object.entries(scores)) {
    if (nextScores[ability as keyof typeof nextScores] !== score) {
      changed = true
      if (score === undefined) {
        delete nextScores[ability as keyof typeof nextScores]
      } else {
        nextScores[ability as keyof typeof nextScores] = score
      }
    }
  }
  if (!changed) return draft
  return {
    ...draft,
    abilities: {
      ...draft.abilities,
      scores: nextScores,
    },
  }
}

export function resolveFeatLabelAtOccurrence(
  draft: CharacterBuilderDraft,
  context: CharacterBuildContext,
  occurrenceKey: string,
): string | undefined {
  const occurrence = findFeatOccurrence(draft, context, occurrenceKey)
  if (!occurrence) return undefined
  const catalogIndex = indexCharacterBuildCatalog(context.catalog)
  const choiceSetId = resolveFeatSelectionChoiceSetId(draft, occurrence, catalogIndex)
  if (!choiceSetId) return undefined
  const selectedIds = draft.choiceSelections[choiceSetId] ?? []
  const featId = selectedIds[0] ? resolveFeatContentId(selectedIds[0], catalogIndex) : undefined
  return featId ? catalogIndex.featsById.get(featId)?.name : undefined
}

export function resolveFeatLabelByContentId(
  featId: string | undefined,
  context: CharacterBuildContext,
): string | undefined {
  if (!featId) return undefined
  const catalogIndex = indexCharacterBuildCatalog(context.catalog)
  const canonical = resolveFeatContentId(featId, catalogIndex)
  return canonical ? catalogIndex.featsById.get(canonical)?.name : undefined
}
