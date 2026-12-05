import type { z } from 'zod'

import { addCustomRefinementIssue } from '../../../../lib/add-custom-refinement-issue'
import { CHALLENGE_RATING_MECHANICS } from '../../../vocab/challenge-rating'
import type { MonsterBody } from '../body'

export function refineExperiencePointsOverride(
  body: MonsterBody,
  ctx: z.RefinementCtx,
  prefix: (string | number)[],
): void {
  if (body.experiencePointsOverride === undefined) return
  const derivedXp = CHALLENGE_RATING_MECHANICS[body.challengeRating].xp
  if (body.challengeRating !== '0') {
    addCustomRefinementIssue(
      ctx,
      'Experience point override is only allowed for challenge rating 0.',
      [...prefix, 'experiencePointsOverride'],
    )
  } else if (body.experiencePointsOverride === derivedXp) {
    addCustomRefinementIssue(
      ctx,
      'Experience point override must differ from the derived CR 0 value.',
      [...prefix, 'experiencePointsOverride'],
    )
  }
}
