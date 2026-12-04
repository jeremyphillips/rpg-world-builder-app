import {
  ABILITY_ENTRIES,
  ABILITY_SCORE_TERM,
  type Ability,
  CHALLENGE_RATING_TERM,
  CREATURE_ARMOR_CLASS_KIND_TERM,
  getArmorCategoryLabel,
  getArmorCategorySentenceForm,
  getContentTypeSentenceForm,
  getCreatureArmorClassKindLabel,
  getTermLabelSingular,
  HIT_POINTS_TERM,
  PASSIVE_PERCEPTION_TERM,
  PROFICIENCY_TERM,
  RECHARGE_DIE_FACES,
  SAVING_THROW_TERM,
  type CreatureArmorSlot,
} from '@rpg/contracts'
import { vocabularyFieldLabel } from '@/features/vocabulary'
import { MONSTER_ADD_LABEL } from '../master-detail/monster-master-detail-labels'

const armorClassLabel = CREATURE_ARMOR_CLASS_KIND_TERM.label

export const MONSTER_HP_MINIMUM_NOTE = '(minimum 1)'

export const MONSTER_ABILITY_SCORES_HEADING = vocabularyFieldLabel(ABILITY_SCORE_TERM, {
  plural: true,
})

export const MONSTER_ARMOR_CLASS_HEADING = armorClassLabel

export const MONSTER_BODY_ARMOR_SLOT_HEADING = getCreatureArmorClassKindLabel('armor')

export const MONSTER_SHIELD_SLOT_HEADING = getArmorCategoryLabel('shields')

export const MONSTER_HIT_POINTS_HEADING = vocabularyFieldLabel(HIT_POINTS_TERM, { plural: true })

export const MONSTER_CHALLENGE_SECTION_HEADING = 'Challenge'

export const MONSTER_CHALLENGE_SECTION_HINT =
  "A monster's Challenge Rating represents its intended challenge and determines its XP and proficiency bonus."

export const MONSTER_CHALLENGE_HEADING = vocabularyFieldLabel(CHALLENGE_RATING_TERM)

export const MONSTER_LAIR_SECTION_HINT =
  'Configure benefits the creature gains when encountered in its lair.'

export const MONSTER_HAS_LAIR_ENHANCEMENTS_LABEL = 'Has lair enhancements'

export const MONSTER_HAS_LAIR_ENHANCEMENTS_HINT =
  'Enables optional in-lair XP and use-count overrides. These apply only when the creature is in its lair.'

export const MONSTER_ADD_IN_LAIR_XP_LABEL = 'Add in-lair XP'

export const MONSTER_LAIR_EXPERIENCE_ADD_HINT = 'Leave unset to use the normal XP award.'

export const MONSTER_LAIR_XP_GROUP_HEADING = 'XP in lair'

export const MONSTER_LAIR_EXPERIENCE_MODE_LABEL = 'XP method'

export const MONSTER_LAIR_EXPERIENCE_MODE_SUGGESTED = 'Suggested'

export const MONSTER_LAIR_EXPERIENCE_MODE_CUSTOM = 'Custom'

export const MONSTER_LAIR_EXPERIENCE_SUGGESTED_CAPTION =
  'Based on the XP for the next Challenge Rating.'

export const MONSTER_LAIR_EXPERIENCE_CUSTOM_LABEL = 'XP amount'

export const MONSTER_LAIR_EXPERIENCE_REMOVE_LABEL = 'Remove in-lair XP'

export const MONSTER_LAIR_EXPERIENCE_UNAVAILABLE =
  'No suggested in-lair XP is available at this CR.'

export const MONSTER_LAIR_EXPERIENCE_UNAVAILABLE_STORED =
  'No suggested in-lair XP is available at this CR. Enter a custom amount or remove in-lair XP.'

export const MONSTER_LEGENDARY_LAIR_USES_HINT =
  "Total uses while in the creature's lair. Leave empty to use the normal count."

export const MONSTER_LEGENDARY_RESISTANCE_LAIR_USES_HINT =
  "Total daily uses while in the creature's lair."

export const MONSTER_SAVE_PROF_LABEL = 'Save prof.'

export function monsterSavingThrowProficiencyAriaLabel(ability: Ability): string {
  const abilityLabel = ABILITY_ENTRIES[ability].label
  return `${abilityLabel} ${SAVING_THROW_TERM.sentence.singular} ${PROFICIENCY_TERM.sentence.singular}`
}

export const MONSTER_AWARDS_ZERO_XP_LABEL = 'Awards 0 XP'

export const MONSTER_AWARDS_ZERO_XP_HINT =
  'Some CR 0 creatures award no XP. When checked, XP shows as 0.'

export const MONSTER_SKILL_MODIFIER_UNAVAILABLE_TOOLTIP =
  'Set a Challenge Rating to determine the proficiency bonus.'

function monsterArmorSlotMidSentenceNoun(slot: CreatureArmorSlot): string {
  if (slot === 'shield') return getArmorCategorySentenceForm('shields', 1)
  return getTermLabelSingular(getCreatureArmorClassKindLabel('armor'))
}

function formatMonsterArmorSlotAddLabel(slot: CreatureArmorSlot): string {
  return `${MONSTER_ADD_LABEL} ${monsterArmorSlotMidSentenceNoun(slot)}`
}

function formatMonsterArmorSlotChangeLabel(slot: CreatureArmorSlot): string {
  return `Change ${monsterArmorSlotMidSentenceNoun(slot)}`
}

function formatMonsterArmorSlotSelectLabel(slot: CreatureArmorSlot): string {
  return `Select ${monsterArmorSlotMidSentenceNoun(slot)}`
}

export const MONSTER_ARMOR_SLOT_EMPTY_LABEL = 'None selected'

export function getMonsterArmorSlotUiCopy(slot: CreatureArmorSlot): {
  add: string
  change: string
  select: string
} {
  return {
    add: formatMonsterArmorSlotAddLabel(slot),
    change: formatMonsterArmorSlotChangeLabel(slot),
    select: formatMonsterArmorSlotSelectLabel(slot),
  }
}
