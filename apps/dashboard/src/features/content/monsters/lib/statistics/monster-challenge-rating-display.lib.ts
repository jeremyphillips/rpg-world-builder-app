import {
  CHALLENGE_RATING_MECHANICS,
  formatMonsterChallengeMetadata,
  type ChallengeRating,
} from '@rpg/contracts'
import type { FieldDerivedMetaConfig } from '@rpg/ui/form'

import { MONSTER_BLANK_CHALLENGE_HINT } from '../form/monster-form-shell-labels'

function resolveMonsterChallengeRatingMetadataText(values: Record<string, unknown>): string {
  const challengeRating = values.challengeRating
  if (typeof challengeRating !== 'string' || challengeRating.length === 0) {
    return MONSTER_BLANK_CHALLENGE_HINT
  }

  const mechanics = CHALLENGE_RATING_MECHANICS[challengeRating as ChallengeRating]
  const awardsZeroXp = values.experiencePointsOverride
  const xp = challengeRating === '0' && awardsZeroXp === 0 ? 0 : mechanics.xp

  return formatMonsterChallengeMetadata({
    experiencePoints: xp,
    proficiencyBonus: mechanics.proficiencyBonus,
  })
}

/** XP / proficiency bonus below the challenge rating select (message region, region gap). */
export function monsterChallengeRatingDerivedMeta(): FieldDerivedMetaConfig {
  return {
    dependsOn: ['challengeRating', 'experiencePointsOverride'],
    metaWhen: (values) => ({
      rows: [{ value: resolveMonsterChallengeRatingMetadataText(values) }],
    }),
  }
}
