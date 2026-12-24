import type { Ability } from '../../../../vocab/ability'
import { buildChoiceSetId } from '../../choice-set'
import type { ChoiceSet } from '../../choice-set'
import type { CharacterBuildCatalogIndex, CharacterBuildContext } from '../../context'
import type { CharacterBuilderDraft } from '../../draft/draft'
import {
  choiceSetContextForActiveOccurrence,
  slotForActiveGrantOccurrence,
} from '../grants/active-grant-choice-set-context'
import { collectActiveCharacterGrants } from '../grants/collect-active-character-grants'
import { resolveFeatContentId } from './feat-grant-eligibility'
import { isFeatGrantOccurrenceComplete } from './resolve-feat-pick-configuration-complete'
import { resolveFeatSelectionChoiceSetId } from '../grants/feat-selection-choice-set-id'

/** First configured Magic Initiate casting ability in deterministic grant order. */
export function resolveConfiguredMagicInitiateCastingAbility(
  draft: CharacterBuilderDraft,
  catalogIndex: CharacterBuildCatalogIndex,
  context: CharacterBuildContext,
): Ability | undefined {
  const characterClass = draft.class.classId
    ? catalogIndex.classes.get(draft.class.classId)
    : undefined
  const cohort = collectActiveCharacterGrants({
    draft,
    catalogIndex,
    characterClass,
    buildContext: context,
  })

  for (const occurrence of cohort) {
    if (
      occurrence.grant.kind !== 'featChoice' &&
      occurrence.grant.kind !== 'exclusiveGrantChoice'
    ) {
      continue
    }
    if (!isFeatGrantOccurrenceComplete(draft, catalogIndex, occurrence)) continue

    const configuration = draft.featConfigurations?.[occurrence.key]
    if (configuration?.kind !== 'magicInitiate') continue

    const choiceSetId = resolveFeatSelectionChoiceSetId(draft, occurrence, catalogIndex)
    if (!choiceSetId) continue
    const selectedIds = draft.choiceSelections[choiceSetId] ?? []
    const featId = resolveFeatContentId(selectedIds[0]!, catalogIndex)
    const feat = featId ? catalogIndex.featsById.get(featId) : undefined
    if (feat?.creation?.kind !== 'magicInitiate') continue

    return configuration.castingAbility
  }

  return undefined
}

/** Casting ability for a feat-granted spell ChoiceSet when it belongs to Magic Initiate. */
export function resolveMagicInitiateCastingAbilityForChoiceSet(
  choiceSet: ChoiceSet,
  draft: CharacterBuilderDraft,
  catalogIndex: CharacterBuildCatalogIndex,
  context: CharacterBuildContext,
): Ability | undefined {
  if (!choiceSet.id.includes(':magic-initiate:')) return undefined

  const characterClass = draft.class.classId
    ? catalogIndex.classes.get(draft.class.classId)
    : undefined
  const cohort = collectActiveCharacterGrants({
    draft,
    catalogIndex,
    characterClass,
    buildContext: context,
  })

  for (const occurrence of cohort) {
    if (
      occurrence.grant.kind !== 'featChoice' &&
      occurrence.grant.kind !== 'exclusiveGrantChoice'
    ) {
      continue
    }
    if (!isFeatGrantOccurrenceComplete(draft, catalogIndex, occurrence)) continue

    const configuration = draft.featConfigurations?.[occurrence.key]
    if (configuration?.kind !== 'magicInitiate') continue

    const featChoiceSetId = resolveFeatSelectionChoiceSetId(draft, occurrence, catalogIndex)
    if (!featChoiceSetId) continue
    const selectedIds = draft.choiceSelections[featChoiceSetId] ?? []
    const featId = resolveFeatContentId(selectedIds[0]!, catalogIndex)
    const feat = featId ? catalogIndex.featsById.get(featId) : undefined
    if (feat?.creation?.kind !== 'magicInitiate') continue

    const slotBase = slotForActiveGrantOccurrence(occurrence)
    const cantripCtx = choiceSetContextForActiveOccurrence(
      occurrence,
      catalogIndex,
      `${slotBase}:magic-initiate:cantrips`,
    )
    const spellCtx = choiceSetContextForActiveOccurrence(
      occurrence,
      catalogIndex,
      `${slotBase}:magic-initiate:level-1`,
    )
    const cantripId = buildChoiceSetId(cantripCtx.sourceType, cantripCtx.sourceId, cantripCtx.slot)
    const spellId = buildChoiceSetId(spellCtx.sourceType, spellCtx.sourceId, spellCtx.slot)

    if (choiceSet.id === cantripId || choiceSet.id === spellId) {
      return configuration.castingAbility
    }
  }

  return undefined
}
