import { abilityAttackBonus } from './ability-attack-bonus'
import { abilitySaveDcValue } from './ability-save-dc-value'

/** Save DC: 8 + proficiency bonus + ability modifier. */
export function abilitySaveDc(abilityScore: number, profBonus: number): number {
  return abilitySaveDcValue({
    abilityScore,
    proficiency: { applies: true, bonus: profBonus },
  })
}

/** Spell attack bonus: proficiency bonus + spellcasting ability modifier. */
export function spellAttackBonus(spellcastingAbilityScore: number, profBonus: number): number {
  return abilityAttackBonus({
    abilityScore: spellcastingAbilityScore,
    proficiency: { applies: true, bonus: profBonus },
  })
}
