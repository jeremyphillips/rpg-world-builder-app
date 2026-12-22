import { buildChoiceSetId } from '../../choice-set'
import type { ChoiceSet } from '../../choice-set'
import type { CharacterBuildCatalogIndex } from '../../context'
import {
  choiceSetContextForActiveOccurrence,
  slotForActiveGrantOccurrence,
} from '../grants/active-grant-choice-set-context'
import { collectActiveCharacterGrants } from '../grants/collect-active-character-grants'
import { resolveFeatSelectionChoiceSetId } from '../grants/feat-selection-choice-set-id'
import type { ChoiceSourceResolver } from '../registry/choice-source-resolver'
import { toolPoolChoiceOptions } from '../../../creature/proficiency/proficiencies'
import { resolveFeatContentId } from './feat-grant-eligibility'
import { isFeatGrantOccurrenceComplete } from './resolve-feat-pick-configuration-complete'

export const SKILLED_PROFICIENCY_CHOICE_SET_SLOT_SUFFIX = ':skilled-proficiencies'

function skilledProficiencyOptions(catalogIndex: CharacterBuildCatalogIndex): ChoiceSet['options'] {
  const skillOptions = [...catalogIndex.skillProficiencies.values()]
    .sort((left, right) => left.name.localeCompare(right.name))
    .map((skill) => ({ id: skill.id, label: skill.name }))

  const toolEquipment = [...catalogIndex.equipment.values()].filter((item) => item.kind === 'tool')
  const toolOptions = toolPoolChoiceOptions(toolEquipment)

  return [...skillOptions, ...toolOptions]
}

/** Emits Skilled combined skill and tool proficiency ChoiceSets on Proficiencies. */
export const resolveFeatCreationProficiencyChoices: ChoiceSourceResolver = (
  draft,
  context,
  catalogIndex,
) => {
  const characterClass = draft.class.classId
    ? catalogIndex.classes.get(draft.class.classId)
    : undefined
  const cohort = collectActiveCharacterGrants({
    draft,
    catalogIndex,
    characterClass,
    buildContext: context,
  })

  const choiceSets: ChoiceSet[] = []

  for (const occurrence of cohort) {
    if (
      occurrence.grant.kind !== 'featChoice' &&
      occurrence.grant.kind !== 'exclusiveGrantChoice'
    ) {
      continue
    }
    if (!isFeatGrantOccurrenceComplete(draft, catalogIndex, occurrence)) continue

    const choiceSetId = resolveFeatSelectionChoiceSetId(draft, occurrence, catalogIndex)
    if (!choiceSetId) continue

    const selectedIds = draft.choiceSelections[choiceSetId] ?? []
    const featId = resolveFeatContentId(selectedIds[0]!, catalogIndex)
    if (!featId) continue

    const feat = catalogIndex.featsById.get(featId)
    if (feat?.creation?.kind !== 'skilled') continue

    const ctx = choiceSetContextForActiveOccurrence(
      occurrence,
      catalogIndex,
      `${slotForActiveGrantOccurrence(occurrence)}${SKILLED_PROFICIENCY_CHOICE_SET_SLOT_SUFFIX}`,
    )

    choiceSets.push({
      id: buildChoiceSetId(ctx.sourceType, ctx.sourceId, ctx.slot),
      sourceType: ctx.sourceType,
      sourceId: ctx.sourceId,
      choiceType: 'skillProficiency',
      min: feat.creation.proficiencyChoices,
      max: feat.creation.proficiencyChoices,
      options: skilledProficiencyOptions(catalogIndex),
      required: false,
      provenance: ctx.provenance,
      label: `${feat.name} proficiencies`,
    })
  }

  return choiceSets
}
