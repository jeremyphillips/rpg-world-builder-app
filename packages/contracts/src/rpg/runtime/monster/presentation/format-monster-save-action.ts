import type { MonsterAction } from '../../../content/monster/action/index'
import { limitedUseSchema } from '../../../primitives/limited-use'
import type { Ability } from '../../../vocab/ability'
import { spellcastingProfileIndex } from '../../../content/monster/spellcasting/spell-casting-source'
import type { SpellCastingSections } from '../../../content/monster/spellcasting/spell-casting-source'
import { formatSaveRulesProse } from '../../creature/stat-block-text/format-save-rules-prose'
import { joinStatBlockProseParagraph, type StatBlockProse } from '../../prose/stat-block-prose'
import { formatMonsterLimitedUseHeading } from './spell-entry-presentation'

type SaveAction = Extract<MonsterAction, { kind: 'save' }>

function formatMonsterSaveActionProse(args: {
  action: SaveAction
  abilityScores: Record<Ability, number>
  proficiencyBonus: number | undefined
  spellcastingAbilityScore?: number
  spellcastingSections?: SpellCastingSections
}): StatBlockProse {
  return formatSaveRulesProse({
    resolution: args.action.resolution,
    abilityScores: args.abilityScores,
    proficiencyBonus: args.proficiencyBonus,
    spellcastingAbilityScore: args.spellcastingAbilityScore,
    profileIndex: args.spellcastingSections
      ? spellcastingProfileIndex(args.spellcastingSections)
      : undefined,
  })
}

/** SRD stat-block heading and body for a monster saving-throw action. */
export function formatMonsterSaveAction(args: {
  action: SaveAction
  /** Resolved display name. Limited-use suffix is applied here and nowhere else. */
  name: string
  abilityScores: Record<Ability, number>
  proficiencyBonus: number | undefined
  spellcastingAbilityScore?: number
  spellcastingSections?: SpellCastingSections
}): { heading: string; body: string; bodyProse: StatBlockProse } {
  const limitedUse = limitedUseSchema.safeParse(args.action.limitedUse).data
  const heading = formatMonsterLimitedUseHeading(args.name, limitedUse)
  const bodyProse = formatMonsterSaveActionProse(args)
  return { heading, body: joinStatBlockProseParagraph(bodyProse), bodyProse }
}
