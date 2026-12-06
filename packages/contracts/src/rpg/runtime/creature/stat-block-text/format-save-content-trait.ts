import type { SavingThrowResolution } from '../../../content/lib/resolution/envelope/schema'
import type { SpellcastingProfileIndex } from '../../../content/lib/ability-reference'
import type { Ability } from '../../../vocab/ability'
import { formatSaveRulesProse } from './format-save-rules-prose'

export function formatSaveContentTraitRulesProse(input: {
  resolution: SavingThrowResolution
  abilityScores: Readonly<Partial<Record<Ability, number>>>
  proficiencyBonus: number | undefined
  spellcastingAbilityScore?: number
  profileIndex?: SpellcastingProfileIndex
}) {
  return formatSaveRulesProse(input)
}
