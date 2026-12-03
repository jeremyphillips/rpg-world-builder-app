import type { FormItem } from '@rpg/ui/form'

import type { ContentFormCtx } from '../forms/registry/content-form-registry'
import { resolutionOutcomeEffectsArray } from './resolution-outcome-effects-array'

export function savingThrowOutcomeEffectsFields(options: {
  ctx: ContentFormCtx
  /** Row-relative array field name (binding `paths.*.effects`). */
  arrayName: string
  listPath: string
  libraryPath: string
  outcomesPath: string
  successEffectsPath: string
  precedingEffectsPath?: string
  outcomeRole: 'failed' | 'success' | 'none'
}): FormItem[] {
  const failedEffects = options.outcomeRole === 'failed'
  const successEffects = options.outcomeRole === 'success'
  const references = failedEffects
    ? {
        role: 'owner' as const,
        linked: [{ path: options.successEffectsPath, amount: 'none' as const }],
      }
    : successEffects
      ? { role: 'linked' as const, amounts: ['none', 'half', 'full'] as const }
      : { role: 'none' as const }

  return [
    resolutionOutcomeEffectsArray({
      ctx: options.ctx,
      name: options.arrayName,
      listPath: options.listPath,
      libraryPath: options.libraryPath,
      outcomesPath: failedEffects ? options.outcomesPath : undefined,
      inlineKinds: ['condition', 'note'],
      references,
      precedingEffectsPath: options.precedingEffectsPath,
    }),
  ]
}
