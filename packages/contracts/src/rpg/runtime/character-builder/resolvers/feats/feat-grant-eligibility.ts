import { classFeaturesUnlockedAtLevel } from '../../../../content/classes/features/class-feature-availability'
import { resolveClassSpellcastingFeature } from '../../../../content/classes/spellcasting/class-spellcasting-ownership'
import type { CharacterClass } from '../../../../content/classes/class'
import type { Feat } from '../../../../content/feat'
import type { FeatChoiceGrant } from '../../../../content/lib/grants'
import { isContentPlayableFor } from '../../../content-access/content-resolution-policy'
import type { Ability } from '../../../../vocab/ability'

type AbilityScores = Partial<Record<Ability, number>>
import type { CharacterBuildCatalogIndex, CharacterBuildContext } from '../../context'
import type { CharacterBuilderDraft } from '../../draft/draft'
import type { ChoiceSet } from '../../choice-set'
import type { ActiveGrantOccurrence } from '../grants/collect-active-character-grants'
import { resolveEffectiveAbilityScores } from '../../abilities/resolve-effective-ability-scores'
import {
  evaluateRequirementExpression,
  type RequirementEvaluationContext,
} from './evaluate-requirement-expression'
import {
  parseGrantOccurrenceKey,
  type GrantOccurrenceKey,
} from '../../../creature/grants/occurrences'
import {
  activeGrantOccurrenceStoresFeatPick,
  resolveFeatSelectionChoiceSetId,
} from '../grants/feat-selection-choice-set-id'

export function resolveFeatContentId(
  slugOrId: string,
  catalogIndex: CharacterBuildCatalogIndex,
): string | undefined {
  if (catalogIndex.featsById.has(slugOrId)) return slugOrId
  return catalogIndex.featsBySlug.get(slugOrId)?.id
}

function sourceRank(occurrence: ActiveGrantOccurrence): number {
  const kind = occurrence.sources[0]?.kind
  if (kind === 'speciesTrait' || kind === 'heritageOption') return 0
  if (kind === 'classFeature') return 1
  if (kind === 'subclassFeature') return 2
  return 3
}

/** Deterministic acquisition order for prerequisite and effective-score evaluation. */
export function sortFeatGrantOccurrences(
  occurrences: readonly ActiveGrantOccurrence[],
  catalogIndex: CharacterBuildCatalogIndex,
): ActiveGrantOccurrence[] {
  const classFeatureOrder = new Map<string, number>()
  for (const characterClass of catalogIndex.classes.values()) {
    characterClass.features.forEach((feature, index) => {
      classFeatureOrder.set(`${characterClass.id}:${feature.id}`, index)
    })
  }
  for (const subclass of catalogIndex.subclasses.values()) {
    subclass.features.forEach((feature, index) => {
      classFeatureOrder.set(`${subclass.id}:${feature.id}`, index)
    })
  }

  return [...occurrences].sort((left, right) => {
    const rankDelta = sourceRank(left) - sourceRank(right)
    if (rankDelta !== 0) return rankDelta

    const levelDelta = left.unlockLevel - right.unlockLevel
    if (levelDelta !== 0) return levelDelta

    const leftSource = left.sources[0]
    const rightSource = right.sources[0]
    const leftOrderKey = `${leftSource?.sourceId ?? ''}:${leftSource?.grantId ?? ''}`
    const rightOrderKey = `${rightSource?.sourceId ?? ''}:${rightSource?.grantId ?? ''}`
    const authoredDelta =
      (classFeatureOrder.get(leftOrderKey) ?? 0) - (classFeatureOrder.get(rightOrderKey) ?? 0)
    if (authoredDelta !== 0) return authoredDelta

    const leftPick = parseGrantOccurrenceKey(left.key).pickIndex ?? 0
    const rightPick = parseGrantOccurrenceKey(right.key).pickIndex ?? 0
    return leftPick - rightPick
  })
}

type PriorPickState = {
  takenFeatIds: Set<string>
  magicInitiateLists: Set<string>
}

function readPriorPicks(
  draft: CharacterBuilderDraft,
  orderedOccurrences: readonly ActiveGrantOccurrence[],
  targetKey: GrantOccurrenceKey,
  catalogIndex: CharacterBuildCatalogIndex,
): PriorPickState {
  const takenFeatIds = new Set<string>()
  const magicInitiateLists = new Set<string>()

  for (const occurrence of orderedOccurrences) {
    if (occurrence.key === targetKey) break
    const choiceSetId = resolveFeatSelectionChoiceSetId(draft, occurrence, catalogIndex)
    if (!choiceSetId) continue
    const selectedIds = draft.choiceSelections[choiceSetId] ?? []
    for (const selected of selectedIds) {
      const featId = resolveFeatContentId(selected, catalogIndex)
      if (featId) takenFeatIds.add(featId)
    }
    const configuration = draft.featConfigurations?.[occurrence.key]
    if (configuration?.kind === 'magicInitiate') {
      magicInitiateLists.add(configuration.list)
    }
  }

  return { takenFeatIds, magicInitiateLists }
}

function isFeatVisible(feat: Feat, context: CharacterBuildContext | undefined): boolean {
  if (context && !isContentPlayableFor(feat, context.playActor)) return false
  return true
}

function categoryMatches(grant: FeatChoiceGrant, feat: Feat): boolean {
  return feat.category === grant.category
}

function buildFeatPool(
  grant: FeatChoiceGrant,
  catalogIndex: CharacterBuildCatalogIndex,
  context: CharacterBuildContext | undefined,
): Feat[] {
  const allFeats = [...catalogIndex.featsById.values()].filter((feat) =>
    isFeatVisible(feat, context),
  )

  if (!grant.allowAnyQualifying) {
    return allFeats.filter((feat) => categoryMatches(grant, feat))
  }

  const preferred = allFeats.filter((feat) => categoryMatches(grant, feat))
  const qualifyingOther = allFeats.filter(
    (feat) =>
      feat.category !== grant.category && (feat.category !== 'origin' || feat.repeatable.allowed),
  )
  return [...preferred, ...qualifyingOther]
}

function hasUnlockedFeature(
  draft: CharacterBuilderDraft,
  catalogIndex: CharacterBuildCatalogIndex,
  featureId: string,
  characterClass: CharacterClass | undefined,
): boolean {
  const level = draft.class.level
  if (characterClass) {
    if (
      classFeaturesUnlockedAtLevel(characterClass.features, level).some((f) => f.id === featureId)
    ) {
      return true
    }
  }
  const subclassId = draft.class.subclassId
  if (subclassId) {
    const subclass = catalogIndex.subclasses.get(subclassId)
    if (
      subclass &&
      classFeaturesUnlockedAtLevel(subclass.features, level).some((f) => f.id === featureId)
    ) {
      return true
    }
  }
  return false
}

export type FeatChoiceEligibilityInput = {
  draft: CharacterBuilderDraft
  catalogIndex: CharacterBuildCatalogIndex
  occurrence: ActiveGrantOccurrence
  grant: FeatChoiceGrant
  characterClass?: CharacterClass
  buildContext?: CharacterBuildContext
  orderedFeatOccurrences: readonly ActiveGrantOccurrence[]
  excludeOccurrenceKey?: GrantOccurrenceKey
}

export function buildEligibleFeatChoiceOptions(
  input: FeatChoiceEligibilityInput,
): ChoiceSet['options'] {
  const prior = readPriorPicks(
    input.draft,
    input.orderedFeatOccurrences,
    input.excludeOccurrenceKey ?? input.occurrence.key,
    input.catalogIndex,
  )

  const { draft } = input

  const orderedPicks = sortFeatGrantOccurrences(
    input.orderedFeatOccurrences.filter((row) =>
      activeGrantOccurrenceStoresFeatPick(input.draft, row),
    ),
    input.catalogIndex,
  )
    .filter((row) => row.key !== (input.excludeOccurrenceKey ?? input.occurrence.key))
    .map((occurrence) => {
      const choiceSetId = resolveFeatSelectionChoiceSetId(draft, occurrence, input.catalogIndex)
      if (!choiceSetId) return undefined
      const featId = (draft.choiceSelections[choiceSetId] ?? [])
        .map((id) => resolveFeatContentId(id, input.catalogIndex))
        .find((id): id is string => id !== undefined)
      return featId ? { occurrenceKey: occurrence.key, featId } : undefined
    })
    .filter((pick): pick is NonNullable<typeof pick> => pick !== undefined)
  const effectiveScores = resolveEffectiveAbilityScores({
    draft,
    featConfigurations: draft.featConfigurations ?? {},
    orderedFeatIds: orderedPicks,
    featsById: input.catalogIndex.featsById,
  })

  const characterClass = input.characterClass
  const spellcastingFeature =
    characterClass !== undefined
      ? resolveClassSpellcastingFeature(characterClass, { runtime: true })
      : undefined

  const requirementContext: RequirementEvaluationContext = {
    characterLevel: draft.class.level,
    effectiveScores: effectiveScores as AbilityScores,
    classSlug: characterClass?.slug,
    classLevel: draft.class.level,
    hasFeature: (featureId) =>
      hasUnlockedFeature(draft, input.catalogIndex, featureId, characterClass),
    hasSpellcastingFeature: spellcastingFeature !== undefined,
  }

  const grant = input.grant
  const recommended = new Set(
    (grant.recommendedFeatIds ?? [])
      .map((slug) => resolveFeatContentId(slug, input.catalogIndex))
      .filter((id): id is string => id !== undefined),
  )

  const candidates = buildFeatPool(grant, input.catalogIndex, input.buildContext)

  const eligible = candidates.filter((feat) => {
    if (!grant.allowAnyQualifying && feat.category !== grant.category) return false

    if (!feat.repeatable.allowed && prior.takenFeatIds.has(feat.id)) return false

    if (
      feat.repeatable.constraint?.kind === 'distinctSpellList' &&
      feat.creation?.kind === 'magicInitiate'
    ) {
      const availableLists = feat.creation.spellLists.filter(
        (list) => !prior.magicInitiateLists.has(list),
      )
      if (availableLists.length === 0) return false
    }

    const prerequisite = evaluateRequirementExpression(feat.prerequisite, requirementContext)
    return prerequisite.ok
  })

  const sortByRecommendation = (left: Feat, right: Feat): number => {
    const leftRec = recommended.has(left.id) ? 0 : 1
    const rightRec = recommended.has(right.id) ? 0 : 1
    if (leftRec !== rightRec) return leftRec - rightRec
    return left.name.localeCompare(right.name)
  }

  return [...eligible].sort(sortByRecommendation).map((feat) => ({
    id: feat.id,
    label: feat.name,
  }))
}
