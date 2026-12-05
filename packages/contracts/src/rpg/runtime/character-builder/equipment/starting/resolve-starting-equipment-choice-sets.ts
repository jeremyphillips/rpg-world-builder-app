import type { CharacterClass } from '../../../../content/classes/class'
import { getContentTypeCapitalizedSentenceLabel } from '../../../../primitives/content/content-type-terms'
import { formatEquipmentPoolLabel } from '../../../../content/lib/grants/equipment-grant'
import type { StartingEquipmentItem } from '../../../../content/classes/character-creation/starting-equipment'
import {
  availableStartingEquipmentOptions,
  findAvailableStartingEquipmentOption,
} from '../../../../content/classes/character-creation/starting-equipment-availability'
import { buildChoiceSetId, type ChoiceSet } from '../../choice-set'
import type { CharacterBuildCatalogIndex } from '../../context'
import type { CharacterBuilderDraft } from '../../draft/draft'
import { readClassPackageChoice, resolvePackageEntryQuantity } from './class-package-choice'
import { resolveEquipmentPoolChoiceOptions } from './equipment-pool-choice-options'

export function startingEquipmentChoiceSetId(classId: string): string {
  return buildChoiceSetId('class', classId, 'starting-equipment')
}

export function nestedStartingEquipmentChoiceSetId(
  classId: string,
  optionId: string,
  itemIndex: number,
): string {
  return buildChoiceSetId('class', classId, `starting-equipment:${optionId}:${itemIndex}`)
}

export function readSelectedStartingEquipmentOptionId(
  draft: CharacterBuilderDraft,
  classId: string,
): string | undefined {
  const choice = draft.equipment?.classPackage
  if (choice?.state === 'selected') return choice.packageId
  if (choice && choice.state !== 'unresolved') return undefined
  return draft.choiceSelections[startingEquipmentChoiceSetId(classId)]?.[0]
}

export type StartingEquipmentResolution =
  /** No class, or the class has no starting equipment options. */
  | 'notApplicable'
  /** Options exist, none selected, no purchases. */
  | 'unresolvedEmpty'
  /** Options exist, none selected, purchases retained (e.g. after a class change). */
  | 'unresolvedWithPurchases'
  | 'selected'

export function resolveStartingEquipmentResolution(
  draft: CharacterBuilderDraft,
  catalogIndex: CharacterBuildCatalogIndex,
): StartingEquipmentResolution {
  const classId = draft.class.classId
  if (!classId) return 'notApplicable'
  const options = catalogIndex.classes.get(classId)?.characterCreation?.startingEquipment?.options
  if (!options?.length) return 'notApplicable'
  if (readSelectedStartingEquipmentOptionId(draft, classId)) return 'selected'
  return (draft.equipment?.purchases.length ?? 0) > 0
    ? 'unresolvedWithPurchases'
    : 'unresolvedEmpty'
}

function nestedChoiceSetForItem(
  characterClass: CharacterClass,
  optionId: string,
  item: Extract<StartingEquipmentItem, { kind: 'choice' }>,
  itemIndex: number,
  catalogIndex: CharacterBuildCatalogIndex,
): ChoiceSet {
  const choose = item.choose ?? 1
  return {
    id: nestedStartingEquipmentChoiceSetId(characterClass.id, optionId, itemIndex),
    sourceType: 'class',
    sourceId: characterClass.id,
    choiceType: 'equipment',
    label: formatEquipmentPoolLabel(item.pool),
    min: choose,
    max: choose,
    options: resolveEquipmentPoolChoiceOptions(item.pool, catalogIndex, characterClass.rulesetId),
    required: true,
  }
}

/** Builds starting-equipment ChoiceSets for the selected class package and nested picks. */
export function resolveStartingEquipmentChoiceSets(
  draft: CharacterBuilderDraft,
  characterClass: CharacterClass,
  catalogIndex: CharacterBuildCatalogIndex,
): ChoiceSet[] {
  const startingEquipment = characterClass.characterCreation?.startingEquipment
  if (!startingEquipment) return []

  const packageChoice = readClassPackageChoice(draft.equipment)
  if (packageChoice.state === 'declined' || packageChoice.state === 'unavailable') return []

  const choiceSets: ChoiceSet[] = [
    {
      id: startingEquipmentChoiceSetId(characterClass.id),
      sourceType: 'class',
      sourceId: characterClass.id,
      choiceType: 'equipment',
      label: `Choose Starting ${getContentTypeCapitalizedSentenceLabel('equipment')}`,
      min: startingEquipment.choose,
      max: startingEquipment.choose,
      options: availableStartingEquipmentOptions(startingEquipment.options).map((option) => ({
        id: option.id,
        label: option.label,
      })),
      required: true,
    },
  ]

  const selectedOptionId = readSelectedStartingEquipmentOptionId(draft, characterClass.id)
  if (!selectedOptionId) return choiceSets

  const selectedOption = findAvailableStartingEquipmentOption(
    startingEquipment.options,
    selectedOptionId,
  )
  if (!selectedOption) return choiceSets

  const entryQuantities =
    packageChoice.state === 'selected' ? packageChoice.overrides.entryQuantities : undefined

  for (const [itemIndex, item] of selectedOption.items.entries()) {
    if (item.kind !== 'choice') continue
    if (resolvePackageEntryQuantity(1, item.id, entryQuantities) <= 0) continue
    choiceSets.push(
      nestedChoiceSetForItem(characterClass, selectedOptionId, item, itemIndex, catalogIndex),
    )
  }

  return choiceSets
}
