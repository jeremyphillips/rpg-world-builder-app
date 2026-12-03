import type { MonsterActionSectionBody } from '../../content/monster/sections/action-section-access'
import type { Ability } from '../../vocab/ability'
import { proficiencyBonusForChallengeRating } from '../../vocab/challenge-rating'
import type { SaveDcContext } from './resolve-save-dc'

/** Save DC context for monster trait and action draft facing from form values. */
export function buildMonsterAuthoringSaveDcContext(input: {
  abilityScores?: Readonly<Partial<Record<Ability, number>>>
  challengeRating?: unknown
  actions?: MonsterActionSectionBody['actions']
  bonusActions?: MonsterActionSectionBody['bonusActions']
  reactions?: MonsterActionSectionBody['reactions']
  legendaryActions?: MonsterActionSectionBody['legendaryActions']
}): SaveDcContext {
  return {
    abilityScores: input.abilityScores,
    proficiencyBonus: proficiencyBonusForChallengeRating(input.challengeRating),
    spellcastingSections: {
      actions: [...(input.actions ?? [])],
      bonusActions: [...(input.bonusActions ?? [])],
      reactions: [...(input.reactions ?? [])],
      legendaryActions: input.legendaryActions,
    },
  }
}
