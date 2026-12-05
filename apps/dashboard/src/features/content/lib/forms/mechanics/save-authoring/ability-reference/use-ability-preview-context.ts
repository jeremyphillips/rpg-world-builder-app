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

function useChallengeRatingAbilityPreview(enabled: boolean): AbilityPreviewContextSnapshot {
  const abilityScores = useWatch({
    name: 'abilityScores',
    disabled: !enabled,
  }) as Partial<Record<Ability, number>> | undefined
  const challengeRating = useWatch({
    name: 'challengeRating',
    disabled: !enabled,
  })
  if (!enabled) return {}
  return {
    abilityScores,
    proficiencyBonus: proficiencyBonusForChallengeRating(challengeRating),
  }
}

function useDirectAbilityPreview(
  paths: { abilityScoresPath: string; proficiencyBonusPath: string } | undefined,
): AbilityPreviewContextSnapshot {
  const abilityScores = useWatch({
    name: paths?.abilityScoresPath ?? 'abilityScores',
    disabled: !paths,
  }) as Partial<Record<Ability, number>> | undefined
  const proficiencyBonus = useWatch({
    name: paths?.proficiencyBonusPath ?? 'proficiencyBonus',
    disabled: !paths,
  }) as number | undefined
  if (!paths) return {}
  return {
    abilityScores,
    proficiencyBonus: typeof proficiencyBonus === 'number' ? proficiencyBonus : undefined,
  }
}

export function useAbilityPreviewContext(
  adapter: AbilityPreviewContextAdapter,
): AbilityPreviewContextSnapshot {
  const challengeRatingPreview = useChallengeRatingAbilityPreview(
    adapter.kind === 'challenge-rating',
  )
  const directPreview = useDirectAbilityPreview(adapter.kind === 'direct' ? adapter : undefined)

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
    return challengeRatingPreview
  }

  return directPreview
}
