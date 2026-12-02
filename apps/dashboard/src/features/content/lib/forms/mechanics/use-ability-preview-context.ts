import {
  playableCharacterAuthoringSaveDcContext,
  proficiencyBonusForChallengeRating,
  type Ability,
  type AbilityPreviewContextAdapter,
} from '@rpg/contracts'
import { useWatch } from 'react-hook-form'

export type AbilityPreviewContextSnapshot = {
  abilityScores?: Partial<Record<Ability, number>>
  proficiencyBonus?: number
}

export function useAbilityPreviewContext(
  adapter: AbilityPreviewContextAdapter,
): AbilityPreviewContextSnapshot {
  if (adapter.kind === 'none') {
    return {}
  }

  if (adapter.kind === 'character') {
    const preview = playableCharacterAuthoringSaveDcContext()
    return {
      abilityScores: preview.abilityScores,
      proficiencyBonus: preview.proficiencyBonus,
    }
  }

  if (adapter.kind === 'challenge-rating') {
    const abilityScores = useWatch({ name: 'abilityScores' }) as
      | Partial<Record<Ability, number>>
      | undefined
    const challengeRating = useWatch({ name: 'challengeRating' })
    return {
      abilityScores,
      proficiencyBonus: proficiencyBonusForChallengeRating(challengeRating),
    }
  }

  const abilityScores = useWatch({ name: adapter.abilityScoresPath }) as
    | Partial<Record<Ability, number>>
    | undefined
  const proficiencyBonus = useWatch({ name: adapter.proficiencyBonusPath }) as number | undefined
  return {
    abilityScores,
    proficiencyBonus: typeof proficiencyBonus === 'number' ? proficiencyBonus : undefined,
  }
}
