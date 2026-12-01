import { abilityModifier } from './ability-modifier'
import type { AbilityPreviewProficiency } from './ability-preview-proficiency'

export type AbilitySaveDcValueInput = {
  abilityScore: number
  proficiency: AbilityPreviewProficiency
}

/** Save DC from an ability score and a required proficiency arm. */
export function abilitySaveDcValue(input: AbilitySaveDcValueInput): number {
  const modifier = abilityModifier(input.abilityScore)
  if (!input.proficiency.applies) {
    return 8 + modifier
  }
  return 8 + input.proficiency.bonus + modifier
}
