import type { MonsterActionSectionBody } from '../../../content/monster/sections/action-section-access'
import { spellcastingProfileIndex } from '../../../content/monster/spellcasting/spell-casting-source'
import type { Ability } from '../../../vocab/ability'
import { proficiencyBonusForChallengeRating } from '../../../vocab/challenge-rating'
import type { SaveDcContext } from '../../creature/save-dc/resolve-save-dc'

/** Save DC context for monster trait and action draft facing from form values. */
export function buildMonsterAuthoringSaveDcContext(input: {
  abilityScores?: Readonly<Partial<Record<Ability, number>>>
  challengeRating?: unknown
  actions?: MonsterActionSectionBody['actions']
  bonusActions?: MonsterActionSectionBody['bonusActions']
  reactions?: MonsterActionSectionBody['reactions']
  legendaryActions?: MonsterActionSectionBody['legendaryActions']
}): SaveDcContext {
  const sections = {
    actions: [...(input.actions ?? [])],
    bonusActions: [...(input.bonusActions ?? [])],
    reactions: [...(input.reactions ?? [])],
    legendaryActions: input.legendaryActions,
  }
  return {
    abilityScores: input.abilityScores,
    proficiencyBonus: proficiencyBonusForChallengeRating(input.challengeRating),
    profileIndex: spellcastingProfileIndex(sections),
  }
}
