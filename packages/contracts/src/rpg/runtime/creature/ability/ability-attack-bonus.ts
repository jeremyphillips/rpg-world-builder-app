import { abilityModifier } from './ability-modifier'
import type { AbilityPreviewProficiency } from './ability-preview-proficiency'
import { weaponAttackBonus } from '../combat/weapon-attack'

export type AbilityAttackBonusInput = {
  abilityScore: number
  proficiency: AbilityPreviewProficiency
}

/** Attack bonus from an ability score and a required proficiency arm. */
export function abilityAttackBonus(input: AbilityAttackBonusInput): number {
  const modifier = abilityModifier(input.abilityScore)
  if (!input.proficiency.applies) {
    return weaponAttackBonus(modifier, false, 0)
  }
  return weaponAttackBonus(modifier, true, input.proficiency.bonus)
}
