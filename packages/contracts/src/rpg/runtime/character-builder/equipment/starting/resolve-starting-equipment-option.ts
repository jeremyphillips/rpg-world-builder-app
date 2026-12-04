import type { EquipmentChoiceGrant } from '../../../../content/lib/grants/equipment-grant'
import type { CharacterWealthGrant } from '../../../../content/lib/grants/wealth-grant'
import type {
  StartingEquipmentGrantedItem,
  StartingEquipmentOption,
} from '../../../../content/classes/character-creation/starting-equipment'
import {
  isProficiencyLinkedStartingEquipmentGrant,
  startingEquipmentGrantEquipmentSlug,
  startingEquipmentGrantProficiencyChoiceId,
} from '../../../../content/classes/character-creation/starting-equipment'
import type { CharacterClass } from '../../../../content/classes/class'
import type { Equipment } from '../../../../content/equipment'
import { toEquipmentContentId } from '../../../creature/equipment'
import type { CharacterBuildCatalogIndex } from '../../context'
import type { CharacterBuilderDraft } from '../../draft/draft'
import { resolveProficiencyLinkedEquipmentGrant } from '../../resolvers/equipment/resolve-proficiency-linked-equipment-grant'
import {
  nestedStartingEquipmentChoiceSetId,
  readSelectedStartingEquipmentOptionId,
} from '../../resolvers/equipment/resolve-starting-equipment-choice-sets'
import { findAvailableStartingEquipmentOption } from '../../../../content/classes/character-creation/starting-equipment-availability'

export type ResolvedStartingEquipmentGrantedItem = {
  kind: 'grant'
  grant: StartingEquipmentGrantedItem
  equipmentId: string
  equipment: Equipment | undefined
}

export type ResolvedStartingEquipmentProficiencyLinkedGrant = {
  kind: 'proficiency_linked_grant'
  grant: StartingEquipmentGrantedItem
  choiceId: string
  status: 'resolved' | 'pending' | 'invalid'
  equipmentId?: string
  equipment?: Equipment
  issue?: string
}

export type ResolvedStartingEquipmentItemChoice = {
  kind: 'choice'
  grant: EquipmentChoiceGrant
  choiceSetId: string
  selectedEquipmentId: string | undefined
  equipment: Equipment | undefined
}

export type ResolvedStartingEquipmentItem =
  | ResolvedStartingEquipmentGrantedItem
  | ResolvedStartingEquipmentProficiencyLinkedGrant
  | ResolvedStartingEquipmentItemChoice

/** Resolved starting-equipment option with catalog lookups for finalize and BENCH-095. */
export type ResolvedStartingEquipmentOption = {
  option: StartingEquipmentOption
  items: ResolvedStartingEquipmentItem[]
  wealth: CharacterWealthGrant | undefined
}

function resolveEquipmentGrant(
  grant: StartingEquipmentGrantedItem,
  rulesetId: string,
  catalogIndex: CharacterBuildCatalogIndex,
): ResolvedStartingEquipmentGrantedItem {
  const equipmentSlug = startingEquipmentGrantEquipmentSlug(grant)
  if (!equipmentSlug) {
    throw new Error('Expected equipment starting-equipment grant target')
  }

  const equipmentId = toEquipmentContentId(rulesetId, equipmentSlug)
  return {
    kind: 'grant',
    grant,
    equipmentId,
    equipment: catalogIndex.equipment.get(equipmentId),
  }
}

function resolveProficiencyLinkedGrant(
  grant: StartingEquipmentGrantedItem,
  classId: string,
  characterClass: CharacterClass,
  draft: CharacterBuilderDraft,
  catalogIndex: CharacterBuildCatalogIndex,
): ResolvedStartingEquipmentProficiencyLinkedGrant {
  const choiceId = startingEquipmentGrantProficiencyChoiceId(grant)!
  const result = resolveProficiencyLinkedEquipmentGrant({
    source: { ownerType: 'class', ownerId: classId, choiceId },
    draft,
    characterClass,
    catalogIndex,
  })

  if (result.status === 'resolved') {
    return {
      kind: 'proficiency_linked_grant',
      grant,
      choiceId,
      status: 'resolved',
      equipmentId: result.equipmentId,
      equipment: result.equipment,
    }
  }

  if (result.status === 'invalid') {
    return {
      kind: 'proficiency_linked_grant',
      grant,
      choiceId,
      status: 'invalid',
      issue: result.issue,
    }
  }

  return {
    kind: 'proficiency_linked_grant',
    grant,
    choiceId,
    status: 'pending',
  }
}

function resolveItemChoice(
  grant: EquipmentChoiceGrant,
  classId: string,
  optionId: string,
  itemIndex: number,
  draft: CharacterBuilderDraft,
  catalogIndex: CharacterBuildCatalogIndex,
): ResolvedStartingEquipmentItemChoice {
  const choiceSetId = nestedStartingEquipmentChoiceSetId(classId, optionId, itemIndex)
  const selectedEquipmentId = draft.choiceSelections[choiceSetId]?.[0]
  return {
    kind: 'choice',
    grant,
    choiceSetId,
    selectedEquipmentId,
    equipment: selectedEquipmentId ? catalogIndex.equipment.get(selectedEquipmentId) : undefined,
  }
}

/** Resolves a starting-equipment option with catalog lookups for the selected package. */
export function resolveStartingEquipmentOption(
  characterClass: CharacterClass,
  option: StartingEquipmentOption,
  draft: CharacterBuilderDraft,
  catalogIndex: CharacterBuildCatalogIndex,
): ResolvedStartingEquipmentOption {
  const rulesetId = characterClass.rulesetId

  return {
    option,
    wealth: option.wealth,
    items: option.items.flatMap((item, itemIndex): ResolvedStartingEquipmentItem[] => {
      if (item.kind === 'grant') {
        if (isProficiencyLinkedStartingEquipmentGrant(item)) {
          return [
            resolveProficiencyLinkedGrant(
              item,
              characterClass.id,
              characterClass,
              draft,
              catalogIndex,
            ),
          ]
        }
        return [resolveEquipmentGrant(item, rulesetId, catalogIndex)]
      }

      return [resolveItemChoice(item, characterClass.id, option.id, itemIndex, draft, catalogIndex)]
    }),
  }
}

/** Explicit grant equipment ids from a resolved starting package — spellcasting focus inference. */
export function listResolvedStartingPackageGrantEquipmentIds(
  resolved: ResolvedStartingEquipmentOption,
  catalogIndex: CharacterBuildCatalogIndex,
): string[] {
  const ids: string[] = []
  for (const item of resolved.items) {
    if (item.kind === 'grant' && item.equipment && catalogIndex.equipment.has(item.equipmentId)) {
      ids.push(item.equipmentId)
    }
    if (
      item.kind === 'proficiency_linked_grant' &&
      item.status === 'resolved' &&
      item.equipmentId &&
      item.equipment &&
      catalogIndex.equipment.has(item.equipmentId)
    ) {
      ids.push(item.equipmentId)
    }
  }
  return ids
}

/** Explicit grant ids from the selected starting package — used for spellcasting focus inference. */
export function listSelectedStartingEquipmentGrantIds(args: {
  characterClass: CharacterClass
  draft: CharacterBuilderDraft
  catalogIndex: CharacterBuildCatalogIndex
}): string[] {
  const { characterClass, draft, catalogIndex } = args
  const startingEquipment = characterClass.characterCreation?.startingEquipment
  if (!startingEquipment) return []

  const selectedOptionId = readSelectedStartingEquipmentOptionId(draft, characterClass.id)
  if (!selectedOptionId) return []

  const selectedOption = findAvailableStartingEquipmentOption(
    startingEquipment.options,
    selectedOptionId,
  )
  if (!selectedOption) return []

  const resolved = resolveStartingEquipmentOption(
    characterClass,
    selectedOption,
    draft,
    catalogIndex,
  )
  return listResolvedStartingPackageGrantEquipmentIds(resolved, catalogIndex)
}
