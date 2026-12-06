import type { StartingWealthRules } from '../../../campaign/rules/starting-wealth'
import type { MagicItemAllowanceRequirement } from '../equipment/inventory/magic-item-selection'
import type { SystemRulesetId } from '../../../primitives/ruleset'
import { findAvailableStartingEquipmentOption } from '../../../content/classes/character-creation/starting-equipment-availability'
import type { StartingEquipmentGrantedItem } from '../../../content/classes/character-creation/starting-equipment'
import {
  appendEquipmentEntry,
  characterWealthFromGrant,
  EMPTY_CHARACTER_EQUIPMENT,
  type CharacterEquipment,
  type CharacterEquipmentEntry,
  type CharacterWealth,
} from '../../character/sheet/equipment-inventory'
import type { CharacterSelectionSource } from '../../character/sheet/selection-sources'
import type { CharacterBuildCatalogIndex } from '../context'
import type { CharacterBuilderDraft } from '../draft/draft'
import type { ChoiceSet } from '../choice-set'
import type { CharacterClass } from '../../../content/classes/class'
import { deriveEquipmentBudgetSummary } from '../equipment/starting/equipment-budget'
import { deriveEquipmentBudgetSummaryFromFunding } from '../equipment/starting/resolve-starting-equipment-funding'
import type { ResolvedStartingEquipmentFunding } from '../equipment/starting/resolve-starting-equipment-funding'
import { deriveEquipmentDraftEntries } from '../equipment/inventory/derive-equipment-draft-entries'
import { readSelectedStartingEquipmentOptionId } from '../equipment/starting/resolve-starting-equipment-choice-sets'
import {
  resolveStartingEquipmentOption,
  type ResolvedStartingEquipmentItem,
} from '../equipment/starting/resolve-starting-equipment-option'

export type {
  ResolvedStartingEquipmentGrantedItem,
  ResolvedStartingEquipmentItem,
  ResolvedStartingEquipmentItemChoice,
  ResolvedStartingEquipmentOption,
  ResolvedStartingEquipmentProficiencyLinkedGrant,
} from '../equipment/starting/resolve-starting-equipment-option'
export { resolveStartingEquipmentOption } from '../equipment/starting/resolve-starting-equipment-option'

// ---------------------------------------------------------------------------
// Character Builder starting-equipment finalization — orchestrates draft
// selections, catalog resolution, and character inventory rows with sources.
// ---------------------------------------------------------------------------

function classStartingEquipmentSource(
  classId: string,
  optionId: string,
): CharacterSelectionSource[] {
  return [{ kind: 'classStartingEquipment', sourceId: classId, grantId: optionId }]
}

function equipmentEntryFromGrant(
  equipmentId: string,
  grant: StartingEquipmentGrantedItem,
  sources: CharacterSelectionSource[],
): CharacterEquipmentEntry {
  return {
    equipmentId,
    quantity: grant.quantity ?? 1,
    equipped: grant.equipped,
    modifiers: grant.modifiers,
    sources,
  }
}

function appendResolvedItem(
  inventory: CharacterEquipment,
  item: ResolvedStartingEquipmentItem,
  sources: CharacterSelectionSource[],
): CharacterEquipment {
  if (item.kind === 'grant') {
    if (!item.equipment) return inventory
    return appendEquipmentEntry(
      inventory,
      item.equipment,
      equipmentEntryFromGrant(item.equipmentId, item.grant, sources),
    )
  }

  if (item.kind === 'proficiency_linked_grant') {
    if (item.status !== 'resolved' || !item.equipmentId || !item.equipment) return inventory
    return appendEquipmentEntry(
      inventory,
      item.equipment,
      equipmentEntryFromGrant(item.equipmentId, item.grant, sources),
    )
  }

  if (!item.selectedEquipmentId || !item.equipment) return inventory

  return appendEquipmentEntry(inventory, item.equipment, {
    equipmentId: item.selectedEquipmentId,
    quantity: 1,
    sources,
  })
}

function emptyStartingEquipmentResult(): {
  equipment: CharacterEquipment
  wealth: CharacterWealth
} {
  return { equipment: EMPTY_CHARACTER_EQUIPMENT, wealth: characterWealthFromGrant(undefined) }
}

function resolveAssemblyRulesetId(
  draft: CharacterBuilderDraft,
  catalogIndex: CharacterBuildCatalogIndex,
  rulesetId?: SystemRulesetId,
): SystemRulesetId | undefined {
  if (rulesetId) return rulesetId
  const classId = draft.class.classId
  if (!classId) return undefined
  return catalogIndex.classes.get(classId)?.rulesetId
}

function assembleFromDraftEquipment(
  draft: CharacterBuilderDraft,
  catalogIndex: CharacterBuildCatalogIndex,
  options?: AssembleStartingEquipmentOptions & {
    characterClass?: CharacterClass
    choiceSets?: readonly ChoiceSet[]
  },
): { equipment: CharacterEquipment; wealth: CharacterWealth } {
  const purchases = draft.equipment!.purchases ?? []
  const budget = options?.funding
    ? deriveEquipmentBudgetSummaryFromFunding({
        funding: options.funding,
        purchases,
        catalogIndex,
      })
    : deriveEquipmentBudgetSummary(draft, catalogIndex, {
        startingWealth: options?.startingWealth,
      })

  const rulesetId = resolveAssemblyRulesetId(draft, catalogIndex, options?.rulesetId)

  return {
    equipment: deriveEquipmentDraftEntries(draft, catalogIndex, {
      startingWealth: options?.startingWealth,
      rulesetId,
      magicItemRequirement: options?.magicItemRequirement,
      characterClass: options?.characterClass,
      choiceSets: options?.choiceSets,
    }),
    wealth: budget?.remaining ?? characterWealthFromGrant(undefined),
  }
}

function assembleFromSelectedPackage(
  draft: CharacterBuilderDraft,
  catalogIndex: CharacterBuildCatalogIndex,
): { equipment: CharacterEquipment; wealth: CharacterWealth } {
  const classId = draft.class.classId
  if (!classId) return emptyStartingEquipmentResult()

  const characterClass = catalogIndex.classes.get(classId)
  const startingEquipment = characterClass?.characterCreation?.startingEquipment
  if (!characterClass || !startingEquipment) return emptyStartingEquipmentResult()

  const selectedOptionId = readSelectedStartingEquipmentOptionId(draft, classId)
  if (!selectedOptionId) return emptyStartingEquipmentResult()

  const option = findAvailableStartingEquipmentOption(startingEquipment.options, selectedOptionId)
  if (!option) return emptyStartingEquipmentResult()

  const resolved = resolveStartingEquipmentOption(characterClass, option, draft, catalogIndex)
  const sources = classStartingEquipmentSource(classId, selectedOptionId)
  const equipment = resolved.items.reduce(
    (inventory, item) => appendResolvedItem(inventory, item, sources),
    EMPTY_CHARACTER_EQUIPMENT,
  )

  return {
    equipment,
    wealth: characterWealthFromGrant(resolved.wealth),
  }
}

export type AssembleStartingEquipmentOptions = {
  /** Pre-resolved funding snapshot — tier rules are not re-resolved when provided. */
  funding?: ResolvedStartingEquipmentFunding
  /** Campaign starting wealth — required for magic-grant assembly when draft equipment is present. */
  startingWealth?: StartingWealthRules
  /** Canonical ruleset id from build context — prefer threading over catalog inference. */
  rulesetId?: SystemRulesetId
  /** Kind policy for magic-item allowances. Omitted paths keep exact provenance lookup. */
  magicItemRequirement?: MagicItemAllowanceRequirement
  characterClass?: CharacterClass
  choiceSets?: readonly ChoiceSet[]
}

/** Assembles finalized equipment and wealth from draft equipment decisions. */
export function assembleStartingEquipment(
  draft: CharacterBuilderDraft,
  catalogIndex: CharacterBuildCatalogIndex,
  options?: AssembleStartingEquipmentOptions,
): { equipment: CharacterEquipment; wealth: CharacterWealth } {
  if (draft.equipment?.skipped) {
    return emptyStartingEquipmentResult()
  }

  if (draft.equipment) {
    return assembleFromDraftEquipment(draft, catalogIndex, options)
  }

  return assembleFromSelectedPackage(draft, catalogIndex)
}
