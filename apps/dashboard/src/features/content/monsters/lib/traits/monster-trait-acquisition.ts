import type { ButtonDropdownItem } from '@rpg/ui'
import {
  CREATURE_TRAIT_GROUPS,
  getCreatureTraitVocabularyEntry,
  type CreatureTraitVocabularyId,
} from '@rpg/contracts'

import {
  parseFamilyAcquisitionItemId,
  toAcquisitionDropdownItems,
  type AcquisitionFamilyOption,
  type AcquisitionMenuOption,
} from '../../../lib/acquisition'
import {
  MONSTER_TRAIT_ACQUISITION_GROUPS,
  MONSTER_TRAIT_TEMPLATE_GROUP,
  projectCreatureTraitAcquisition,
} from '../../../lib/acquisition/project-creature-trait-acquisition'
import {
  CREATURE_TRAIT_CUSTOM_ITEM_ID,
  CREATURE_TRAIT_SAVE_ITEM_ID,
} from '../../../lib/creature-traits/creature-trait-add-menu'

export { MONSTER_TRAIT_ACQUISITION_GROUPS }

export const MONSTER_TRAIT_CUSTOM_ID = CREATURE_TRAIT_CUSTOM_ITEM_ID

const TEMPLATE_GROUP_ID = MONSTER_TRAIT_TEMPLATE_GROUP.id

export type MonsterTraitAcquisitionGroupId =
  | (typeof CREATURE_TRAIT_GROUPS)[number]
  | typeof TEMPLATE_GROUP_ID

export type MonsterTraitAcquisitionChoice =
  | { type: 'preset'; presetId: CreatureTraitVocabularyId }
  | { type: 'family'; acquisitionId: string }
  | { type: 'custom' }
  | { type: 'save' }

export function parseMonsterTraitAcquisitionId(
  id: string,
): MonsterTraitAcquisitionChoice | undefined {
  if (id === MONSTER_TRAIT_CUSTOM_ID) return { type: 'custom' }
  if (id === CREATURE_TRAIT_SAVE_ITEM_ID) return { type: 'save' }
  if (parseFamilyAcquisitionItemId(id)) return { type: 'family', acquisitionId: id }
  if (id.startsWith('preset:')) {
    const presetId = id.slice('preset:'.length)
    if (!getCreatureTraitVocabularyEntry(presetId)) return undefined
    return { type: 'preset', presetId: presetId as CreatureTraitVocabularyId }
  }
  return undefined
}

export function monsterTraitTemplateAcquisitionOptions(
  rulesetId: string,
  traits: readonly { templateId?: string; familyId?: string }[],
): AcquisitionMenuOption[] {
  return projectCreatureTraitAcquisition({
    host: 'monster',
    rulesetId,
    traits,
  }).items.filter((option) => option.groupId === TEMPLATE_GROUP_ID)
}

export function monsterTraitAcquisitionOptions(input: {
  rulesetId: string
  traits: readonly {
    id: string
    definitionId?: string
    templateId?: string
    familyId?: string
    damageTypeId?: string
    recognizedPresetId?: string
  }[]
}): AcquisitionMenuOption[] {
  return projectCreatureTraitAcquisition({
    host: 'monster',
    rulesetId: input.rulesetId,
    traits: input.traits,
  }).items
}

export function monsterTraitAcquisitionDropdownItems(
  input: Parameters<typeof monsterTraitAcquisitionOptions>[0],
): ButtonDropdownItem[] {
  return toAcquisitionDropdownItems(monsterTraitAcquisitionOptions(input))
}

export type { AcquisitionFamilyOption }
