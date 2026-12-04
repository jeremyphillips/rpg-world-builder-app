import {
  getMonsterReactionFieldLabel,
  getSpellAtomicEffectKindLabel,
  RECHARGE_DIE_FACES,
} from '@rpg/contracts'

export const MONSTER_ACTION_DAMAGE_FIELD_LABEL = getSpellAtomicEffectKindLabel('damage')
export const MONSTER_ACTION_ATTACK_PREVIEW_DAMAGE_LABEL = MONSTER_ACTION_DAMAGE_FIELD_LABEL
export const MONSTER_ACTION_ATTACK_PREVIEW_EXTRA_LABEL = 'Extra'
export const MONSTER_ACTION_DISTANCE_SECTION_LEGEND = 'Distance'
export const MONSTER_ACTION_REACH_FIELD_LABEL = 'Melee reach'
export const MONSTER_ACTION_ATTACK_PREVIEW_REACH_LABEL = 'Reach'
export const MONSTER_ACTION_ATTACK_PREVIEW_RANGE_LABEL = 'Range'
export const MONSTER_ACTION_ATTACK_PREVIEW_PROPERTIES_LABEL = 'Properties'
export const MONSTER_ATTACK_BONUS_LABEL = 'Attack bonus'
export const MONSTER_ATTACK_BONUS_INCLUDE_PROFICIENCY_LABEL = 'Include proficiency bonus'
export const MONSTER_ATTACK_BONUS_INCLUDE_PROFICIENCY_HINT =
  "Adds the creature's proficiency bonus to the attack roll. Normally enabled for custom attacks."
export const MONSTER_SAVE_DC_ABILITY_LABEL = 'DC ability'
export const MONSTER_SAVE_DC_PROFICIENCY_LABEL = 'Include proficiency bonus'
export const MONSTER_LIMIT_RECHARGES_ON_LABEL = 'Recharges on'

/** Authoring hint for recharge threshold — matches stat-block recharge roll notation. */
export function monsterLimitRechargesOnHint(minRoll: unknown): string {
  const roll = normalizeRechargeMinRoll(minRoll)
  const rechargesOn =
    roll === undefined
      ? `Recharges on …–${RECHARGE_DIE_FACES}`
      : roll >= RECHARGE_DIE_FACES
        ? `Recharges on ${RECHARGE_DIE_FACES}`
        : `Recharges on ${roll}–${RECHARGE_DIE_FACES}`
  return `Roll a d6 at the start of each turn. ${rechargesOn}.`
}

function normalizeRechargeMinRoll(minRoll: unknown): number | undefined {
  if (minRoll === null || minRoll === undefined || minRoll === '') return undefined
  const value = typeof minRoll === 'number' ? minRoll : Number(minRoll)
  if (!Number.isFinite(value) || !Number.isInteger(value)) return undefined
  if (value < 2 || value > RECHARGE_DIE_FACES) return undefined
  return value
}
export const MONSTER_TRIGGER_LABEL = getMonsterReactionFieldLabel('trigger')
export const MONSTER_TRIGGER_PLACEHOLDER = 'When this reaction can be used'
export const MONSTER_PARRY_AC_BONUS_LABEL = 'AC bonus'
export const MONSTER_PARRY_AC_BONUS_HINT = 'Added against the triggering attack.'
export const MONSTER_PARRY_FOLLOW_UP_LABEL = 'Attack'
export const MONSTER_PARRY_FOLLOW_UP_HINT = 'Choose an existing attack from Actions.'
export const MONSTER_LEAP_DISTANCE_LABEL = 'Jump distance'
export const MONSTER_LEAP_DISTANCE_HINT = 'How far the creature jumps.'
export const MONSTER_LEAP_MOVEMENT_LABEL = 'Movement spent'
export const MONSTER_LEAP_MOVEMENT_HINT = 'Movement required to make the jump.'
export function formatLeapWalkSpeedHint(walkFeet: number): string {
  return `${MONSTER_LEAP_MOVEMENT_HINT} Walk Speed: ${walkFeet} ft.`
}
export const MONSTER_TELEPORT_DISTANCE_LABEL = 'Distance'
export const MONSTER_TELEPORT_DISTANCE_HINT = 'How far it teleports.'
export const MONSTER_TELEPORT_PASSENGER_LEGEND = 'Another creature'
export const MONSTER_TELEPORT_PASSENGER_HINT =
  'Optional restrictions on the other creature. The sentence begins with "itself or a …".'
export const MONSTER_TELEPORT_WITHIN_LABEL = 'Within'
export const MONSTER_TELEPORT_WITHIN_HINT = 'How close that creature must be.'
export const MONSTER_TAKE_ACTIONS_ACTIONS_LABEL = 'Actions'
export const MONSTER_TAKE_ACTIONS_CHOICE_LABEL = 'Action behavior'
export const MONSTER_TAKE_ACTIONS_BEHAVIOR_HINT_DISABLED =
  'Choose at least two actions to configure behavior.'
export const MONSTER_TAKE_ACTIONS_CHOICE_ONE = 'Chooses one'
export const MONSTER_TAKE_ACTIONS_CHOICE_EACH = 'Uses each'
export const MONSTER_TAKE_ACTIONS_RESTRICTION_LABEL = 'Restriction'
export const MONSTER_TAKE_ACTIONS_RESTRICTION_HINT = 'Leading clause, without a final period.'
export const MONSTER_TAKE_ACTIONS_RESTRICTION_PLACEHOLDER = 'While in Dim Light or darkness'
export const MONSTER_ACTION_REFERENCE_ACQUISITION_LABEL = 'Use existing action'
export const MONSTER_ACTION_REFERENCE_UNNAMED_TITLE = 'Use action'
export const MONSTER_ACTION_REFERENCE_CHOOSE_SOURCE = 'Choose a source action'
export const MONSTER_ACTION_REFERENCE_SOURCE_UNAVAILABLE = 'Source action unavailable'

export function formatMonsterActionReferenceUseTitle(names: string): string {
  return `Use ${names}`
}

export function formatMonsterActionReferenceUsesSummary(names: string): string {
  return `Uses ${names}`
}
export const MONSTER_REACTION_REFERENCE_HINT =
  'The reaction uses this action. The action stays in Actions.'
export const MONSTER_REACTION_ADDITIONAL_RULES_LABEL = 'Additional rules'
export const MONSTER_REACTION_ADDITIONAL_RULES_HINT =
  'Additional restrictions or effects when using the referenced action.'
export const MONSTER_REACTION_CAST_SPELL_DESCRIPTION = 'Cast a spell in response to a trigger.'
export const MONSTER_REACTION_CUSTOM_LABEL = 'Custom reaction'
export const MONSTER_REACTION_CUSTOM_DESCRIPTION = 'Add a reaction with its own trigger.'
export const MONSTER_ADDITIONAL_CONDITION_LABEL =
  getMonsterReactionFieldLabel('additionalCondition')
export const MONSTER_ADDITIONAL_CONDITION_HINT = "Each spell's own trigger always applies."
