import type { Feat } from '../../../../content/feat'
import type { FeatChoiceGrant } from '../../../../content/lib/grants'
import { ABILITY_SCORE_IMPROVEMENT_FEAT_ID } from '../../../../content/classes/class-asi-defaults'
import type { ChoiceSet } from '../../choice-set'
import type { CharacterBuildCatalogIndex, CharacterBuildContext } from '../../context'
import type { CharacterBuilderDraft } from '../../draft/draft'
import type { ActiveGrantOccurrence } from '../grants/collect-active-character-grants'
import {
  PICKER_DISABLED_REASON_SELECTION_FULL,
  type PickerItemStateBase,
} from '../picker/picker-item-state'
import {
  buildEligibleFeatChoiceOptions,
  resolveFeatContentId,
  type FeatChoiceEligibilityInput,
} from './feat-grant-eligibility'
import { evaluateRequirementExpression } from './evaluate-requirement-expression'
import { resolveEffectiveAbilityScores } from '../../abilities/resolve-effective-ability-scores'

export type FeatPickerItemState = PickerItemStateBase & {
  isAlreadySelected: boolean
  isSelectionFull: boolean
  canSelect: boolean
}

export type FeatPickerItem = {
  featId: string
  label: string
  state: FeatPickerItemState
  feat: Feat
}

export type ResolveFeatPickerItemsArgs = {
  draft: CharacterBuilderDraft
  context: CharacterBuildContext
  catalogIndex: CharacterBuildCatalogIndex
  occurrence: ActiveGrantOccurrence
  grant: FeatChoiceGrant
  orderedFeatOccurrences: readonly ActiveGrantOccurrence[]
  choiceSet: ChoiceSet
  selectedIds: readonly string[]
  excludeCurrentOccurrenceFromCapacity?: boolean
}

function buildIneligibleReason(
  feat: Feat,
  eligibleIds: ReadonlySet<string>,
  input: FeatChoiceEligibilityInput,
): string | undefined {
  if (eligibleIds.has(feat.id)) return undefined

  if (!feat.repeatable.allowed) {
    const allSelected = Object.values(input.draft.choiceSelections).flat()
    for (const selected of allSelected) {
      const id = resolveFeatContentId(selected, input.catalogIndex)
      if (id === feat.id) {
        return 'Already chosen from another source'
      }
    }
  }

  const result = evaluateRequirementExpression(feat.prerequisite, {
    characterLevel: input.draft.class.level,
    effectiveScores: resolveEffectiveAbilityScores({
      draft: input.draft,
      featConfigurations: input.draft.featConfigurations ?? {},
      orderedFeatIds: [],
      featsById: input.catalogIndex.featsById,
    }),
    classSlug: input.characterClass?.slug,
    classLevel: input.draft.class.level,
    hasFeature: () => false,
    hasSpellcastingFeature: false,
  })

  if (result.ok === false && result.reason === 'missing') {
    return 'Complete ability scores in Abilities first'
  }

  return 'Requirements not met'
}

export function resolveFeatPickerItems(args: ResolveFeatPickerItemsArgs): FeatPickerItem[] {
  const {
    draft,
    context,
    catalogIndex,
    occurrence,
    grant,
    orderedFeatOccurrences,
    choiceSet,
    selectedIds,
    excludeCurrentOccurrenceFromCapacity,
  } = args

  const eligibilityInput: FeatChoiceEligibilityInput = {
    draft,
    catalogIndex,
    occurrence,
    grant,
    characterClass: draft.class.classId ? catalogIndex.classes.get(draft.class.classId) : undefined,
    buildContext: context,
    orderedFeatOccurrences,
    excludeOccurrenceKey: excludeCurrentOccurrenceFromCapacity ? occurrence.key : undefined,
  }

  const eligibleOptions = buildEligibleFeatChoiceOptions(eligibilityInput)
  const eligibleIds = new Set(eligibleOptions.map((option) => option.id))
  const recommended = new Set(
    (grant.recommendedFeatIds ?? [])
      .map((slug) => resolveFeatContentId(slug, catalogIndex))
      .filter((id): id is string => id !== undefined),
  )

  const selectedSet = new Set(
    selectedIds
      .map((id) => resolveFeatContentId(id, catalogIndex) ?? id)
      .filter((id): id is string => Boolean(id)),
  )
  const isSelectionFull =
    excludeCurrentOccurrenceFromCapacity === true ? false : selectedIds.length >= choiceSet.max

  const poolFeats = [...catalogIndex.featsById.values()].filter((feat) => {
    if (!grant.allowAnyQualifying && feat.category !== grant.category) return false
    if (grant.allowAnyQualifying) {
      if (feat.category === grant.category) return true
      if (feat.category === 'origin' && !feat.repeatable.allowed) return false
      return true
    }
    return true
  })

  const hideAsiDuplicate =
    grant.allowAnyQualifying &&
    grant.recommendedFeatIds?.includes(ABILITY_SCORE_IMPROVEMENT_FEAT_ID) === true

  return poolFeats
    .filter((feat) => {
      if (hideAsiDuplicate && feat.slug === ABILITY_SCORE_IMPROVEMENT_FEAT_ID) {
        return false
      }
      return true
    })
    .map((feat) => {
      const isEligible = eligibleIds.has(feat.id)
      const isAlreadySelected = selectedSet.has(feat.id)
      const disabledReasons: string[] = []
      if (!isEligible) {
        const reason = buildIneligibleReason(feat, eligibleIds, eligibilityInput)
        if (reason) disabledReasons.push(reason)
      }
      if (isSelectionFull && !isAlreadySelected) {
        disabledReasons.push(PICKER_DISABLED_REASON_SELECTION_FULL)
      }
      const canSelect = isEligible && !isSelectionFull && !isAlreadySelected

      return {
        featId: feat.id,
        label: feat.name,
        feat,
        state: {
          isAvailable: true,
          isRecommended: recommended.has(feat.id),
          disabledReasons,
          isAlreadySelected,
          isSelectionFull,
          canSelect,
        },
      }
    })
    .sort((left, right) => {
      const leftRec = left.state.isRecommended ? 0 : 1
      const rightRec = right.state.isRecommended ? 0 : 1
      if (leftRec !== rightRec) return leftRec - rightRec
      return left.label.localeCompare(right.label)
    })
}

export function resolveFeatPickerPoolHasIneligible(items: readonly FeatPickerItem[]): boolean {
  return items.some(
    (item) => item.state.disabledReasons.length > 0 && !item.state.isAlreadySelected,
  )
}
