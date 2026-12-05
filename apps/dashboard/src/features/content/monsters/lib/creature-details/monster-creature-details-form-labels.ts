import {
  getCreatureLanguageFluencyLabel,
  getProficiencyDomainCollectionLabel,
  getProficiencyGrantCompactAddLabel,
  LANGUAGE_TERM,
  PASSIVE_PERCEPTION_TERM,
  SENSE_TERM,
} from '@rpg/contracts'
import { vocabularyFieldLabel } from '@/features/vocabulary'

export const MONSTER_SENSES_HINT = 'Add special senses and their ranges.'
export const MONSTER_TELEPATHY_HINT =
  "Specify the range of this creature's telepathic communication."
export const MONSTER_DAMAGE_DEFENSES_HINT =
  'Choose damage types this creature is vulnerable, resistant, or immune to.'
export const MONSTER_CONDITION_IMMUNITIES_HINT =
  'Choose conditions that cannot affect this creature, such as Charmed or Poisoned.'
export const MONSTER_SPEAKS_LABEL = getCreatureLanguageFluencyLabel('speaks')
export const MONSTER_UNDERSTANDS_ONLY_LABEL = getCreatureLanguageFluencyLabel('understands-only')
export const MONSTER_ADD_SKILL_LABEL = getProficiencyGrantCompactAddLabel('skill')
export const MONSTER_LANGUAGES_FIELD_LABEL = vocabularyFieldLabel(LANGUAGE_TERM, { plural: true })
export const MONSTER_LANGUAGES_FIELD_HINT = 'Choose languages this monster understands.'
export const MONSTER_ADD_SENSE_LABEL = `Add ${vocabularyFieldLabel(SENSE_TERM)}`
export const MONSTER_SPECIAL_SENSE_SUPPORTING_LABEL = `Special ${vocabularyFieldLabel(SENSE_TERM)}`
export const MONSTER_PASSIVE_PERCEPTION_LABEL = vocabularyFieldLabel(PASSIVE_PERCEPTION_TERM)

export const MONSTER_WEAPON_PROFICIENCIES_HEADING = getProficiencyDomainCollectionLabel('weapon')

export const MONSTER_WEAPON_PROFICIENCY_MODE_HINT =
  'Most monsters are proficient with specific weapons. Use categories for broader weapon proficiencies.'

export const MONSTER_WEAPON_PROFICIENCY_CATEGORIES_HINT =
  'Categories include all weapons in that group.'

export const MONSTER_WEAPON_OWNED_PROFICIENCY_RECOMMENDATIONS_SOURCE =
  'Owned weapons without proficiency'

export const MONSTER_WEAPON_PROFICIENCY_RECOMMENDATION_ADD_LABEL = '+ Add'

export function formatMonsterWeaponProficiencyBulkAddAriaLabel(count: number): string {
  return `Add all ${count} weapon proficiencies`
}
