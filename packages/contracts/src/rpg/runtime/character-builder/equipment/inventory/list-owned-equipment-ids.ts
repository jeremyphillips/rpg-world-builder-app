import { findAvailableStartingEquipmentOption } from '../../../../content/classes/character-creation/starting-equipment-availability'
import type { CharacterClass } from '../../../../content/classes/class'
import type { CharacterBuildCatalogIndex } from '../../context'
import type { CharacterBuilderDraft } from '../../draft/draft'
import { listSelectedStartingEquipmentGrantIds } from '../starting/resolve-starting-equipment-option'
import {
  nestedStartingEquipmentChoiceSetId,
  readSelectedStartingEquipmentOptionId,
} from '../../resolvers/equipment/resolve-starting-equipment-choice-sets'

export function listOwnedEquipmentIds(args: {
  characterClass: CharacterClass
  catalogIndex: CharacterBuildCatalogIndex
  draft?: CharacterBuilderDraft
}): Set<string> {
  const ids = new Set<string>()
  const draft = args.draft
  for (const purchase of draft?.equipment?.purchases ?? []) ids.add(purchase.equipmentId)
  for (const grant of draft?.equipment?.grants ?? []) ids.add(grant.equipmentId)
  if (!draft) return ids

  for (const equipmentId of listSelectedStartingEquipmentGrantIds({ ...args, draft })) {
    ids.add(equipmentId)
  }
  addNestedStartingPackageChoiceSelections(ids, args, draft)
  return ids
}

function addNestedStartingPackageChoiceSelections(
  ids: Set<string>,
  args: {
    characterClass: CharacterClass
    catalogIndex: CharacterBuildCatalogIndex
    draft?: CharacterBuilderDraft
  },
  draft: CharacterBuilderDraft,
): void {
  const optionId = readSelectedStartingEquipmentOptionId(draft, args.characterClass.id)
  const startingEquipment = args.characterClass.characterCreation?.startingEquipment
  const selectedOption =
    optionId && startingEquipment
      ? findAvailableStartingEquipmentOption(startingEquipment.options, optionId)
      : undefined
  if (!selectedOption || !optionId) return

  for (const [itemIndex, item] of selectedOption.items.entries()) {
    if (item.kind !== 'choice') continue
    const choiceSetId = nestedStartingEquipmentChoiceSetId(
      args.characterClass.id,
      optionId,
      itemIndex,
    )
    for (const equipmentId of draft.choiceSelections[choiceSetId] ?? []) ids.add(equipmentId)
  }
}
