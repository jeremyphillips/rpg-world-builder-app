import type { SavingThrowResolution } from '../../../content/lib/resolution/envelope/schema'
import type { SpellcastingProfileIndex } from '../../../content/lib/ability-reference'
import type { Ability } from '../../../vocab/ability'
import { formatSaveRulesProse } from './format-save-rules-prose'
import { joinStatBlockProseParagraph } from '../../prose/stat-block-prose'
import type { SaveDcContext } from '../save-dc/resolve-save-dc'

export function formatSaveContentTraitRulesProse(input: {
  resolution: SavingThrowResolution
  abilityScores: Readonly<Partial<Record<Ability, number>>>
  proficiencyBonus: number | undefined
  spellcastingAbilityScore?: number
  profileIndex?: SpellcastingProfileIndex
}) {
  return formatSaveRulesProse(input)
}

export function formatSaveContentTraitRulesText(input: {
  resolution: SavingThrowResolution
  context: SaveDcContext
}): string {
  return joinStatBlockProseParagraph(
    formatSaveContentTraitRulesProse({
      resolution: input.resolution,
      abilityScores: input.context.abilityScores ?? {},
      proficiencyBonus: input.context.proficiencyBonus,
      spellcastingAbilityScore: input.context.spellcastingAbilityScore,
      profileIndex: input.context.profileIndex,
    }),
  )
}
