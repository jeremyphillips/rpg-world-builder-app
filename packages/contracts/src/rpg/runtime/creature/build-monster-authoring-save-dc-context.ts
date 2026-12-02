import type { MonsterAction } from '../../content/monster/action'
import type { Ability } from '../../vocab/ability'
import { proficiencyBonusForChallengeRating } from '../../vocab/challenge-rating'
import type { SaveDcContext } from './resolve-save-dc'

/** Save DC context for monster trait and action draft facing from form values. */
export function buildMonsterAuthoringSaveDcContext(input: {
  abilityScores?: Readonly<Partial<Record<Ability, number>>>
  challengeRating?: unknown
  actions?: readonly MonsterAction[]
  bonusActions?: readonly MonsterAction[]
  reactions?: readonly MonsterAction[]
  legendaryActions?: readonly MonsterAction[]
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
