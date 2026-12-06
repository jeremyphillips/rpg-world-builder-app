import { resolutionOutcomeEffectSchema, type ResolutionOutcomeEffect } from '@rpg/contracts'
import type { FormItem } from '@rpg/ui/form'

import type { ContentFormCtx } from '../forms/registry/content-form-registry'
import { resolutionOutcomeEffectsArray } from './resolution-outcome-effects-array'

const SAVE_OUTCOME_EFFECT_BINDINGS = {
  'effect-reference': 'linked-library',
  condition: 'inline',
  note: 'inline',
} as const satisfies Record<ResolutionOutcomeEffect['kind'], 'linked-library' | 'inline'>

type InlineSaveOutcomeEffectKind = {
  [Kind in ResolutionOutcomeEffect['kind']]: (typeof SAVE_OUTCOME_EFFECT_BINDINGS)[Kind] extends 'inline'
    ? Kind
    : never
}[ResolutionOutcomeEffect['kind']]

const INLINE_SAVE_OUTCOME_EFFECT_KINDS = resolutionOutcomeEffectSchema.options
  .map((option) => option.shape.kind.value)
  .filter(
    (kind): kind is InlineSaveOutcomeEffectKind => SAVE_OUTCOME_EFFECT_BINDINGS[kind] === 'inline',
  )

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
      inlineKinds: INLINE_SAVE_OUTCOME_EFFECT_KINDS,
      references,
      precedingEffectsPath: options.precedingEffectsPath,
    }),
  ]
}
