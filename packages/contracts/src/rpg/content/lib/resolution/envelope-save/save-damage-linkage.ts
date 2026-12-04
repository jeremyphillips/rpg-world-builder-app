import type { z } from 'zod'

import { addCustomRefinementIssue } from '../../../../../lib/add-custom-refinement-issue'

type SaveLinkageEffect = { id?: string; kind: string }
type SaveLinkageReference = { kind: string; effectId?: string; amount?: string }
type SaveLinkageOutcome = { result: string; effects?: readonly SaveLinkageReference[] }

function damageIdsReferenced(
  outcome: SaveLinkageOutcome | undefined,
  damageIds: ReadonlySet<string>,
): Map<string, number> {
  const indexes = new Map<string, number>()
  outcome?.effects?.forEach((effect, index) => {
    if (effect.kind !== 'effect-reference' || !effect.effectId) return
    if (!damageIds.has(effect.effectId)) return
    if (!indexes.has(effect.effectId)) indexes.set(effect.effectId, index)
  })
  return indexes
}

/** Failed and successful saves reference the same damage definitions; failed amount is full. */
export function refineSaveDamageLinkage(
  resolution: {
    effects: readonly SaveLinkageEffect[]
    outcomes: readonly SaveLinkageOutcome[]
  },
  ctx: z.RefinementCtx,
  pathPrefix: (string | number)[] = [],
): void {
  const damageIds = new Set(
    resolution.effects.flatMap((effect) =>
      effect.kind === 'damage' && effect.id ? [effect.id] : [],
    ),
  )
  const failedIndex = resolution.outcomes.findIndex((outcome) => outcome.result === 'failed-save')
  const successIndex = resolution.outcomes.findIndex(
    (outcome) => outcome.result === 'successful-save',
  )
  const failed = failedIndex >= 0 ? resolution.outcomes[failedIndex] : undefined
  const success = successIndex >= 0 ? resolution.outcomes[successIndex] : undefined
  const failedRefs = damageIdsReferenced(failed, damageIds)
  const successRefs = damageIdsReferenced(success, damageIds)

  const issuePath = (suffix: (string | number)[]) => [...pathPrefix, ...suffix]

  failed?.effects?.forEach((effect, effectIndex) => {
    if (effect.kind !== 'effect-reference' || !effect.effectId) return
    if (!damageIds.has(effect.effectId)) return
    if (effect.amount === 'full') return
    addCustomRefinementIssue(
      ctx,
      'Failed save damage is the full amount.',
      issuePath(['outcomes', failedIndex, 'effects', effectIndex, 'amount']),
    )
  })

  resolution.effects.forEach((effect, effectIndex) => {
    if (effect.kind !== 'damage' || !effect.id) return
    if (failedRefs.has(effect.id)) return
    addCustomRefinementIssue(
      ctx,
      'Each damage definition is referenced by the failed save.',
      issuePath(['effects', effectIndex]),
    )
  })

  for (const [effectId, effectIndex] of failedRefs) {
    if (successRefs.has(effectId)) continue
    addCustomRefinementIssue(
      ctx,
      'Successful save must reference each failed-save damage definition.',
      issuePath(['outcomes', failedIndex, 'effects', effectIndex, 'effectId']),
    )
  }

  for (const [effectId, effectIndex] of successRefs) {
    if (failedRefs.has(effectId)) continue
    addCustomRefinementIssue(
      ctx,
      'Successful save damage must match a failed-save damage definition.',
      issuePath(['outcomes', successIndex, 'effects', effectIndex, 'effectId']),
    )
  }
}
