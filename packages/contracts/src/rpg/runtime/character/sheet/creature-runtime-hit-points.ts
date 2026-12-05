import { z } from 'zod'

import { addCustomRefinementIssue } from '../../../../lib/add-custom-refinement-issue'

/**
 * Runtime hit points for owned sheets or encounter state.
 *
 * This represents mutable creature state, not monster catalog stat-block text.
 */
export const creatureRuntimeHitPointsSchema = z
  .object({
    base: z.number().int().min(0),
    current: z.number().int().min(0),
    temporary: z.number().int().min(0),
  })
  .superRefine((hitPoints, ctx) => {
    if (hitPoints.current > hitPoints.base) {
      addCustomRefinementIssue(ctx, 'Current hit points cannot exceed the maximum.', ['current'])
    }
  })

export type CreatureRuntimeHitPoints = z.infer<typeof creatureRuntimeHitPointsSchema>
