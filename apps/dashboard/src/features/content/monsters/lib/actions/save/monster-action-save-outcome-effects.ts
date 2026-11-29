import type { FormItem } from '@rpg/ui/form'

import { resolutionOutcomeEffectsArray } from '../../../../lib/effects/resolution-outcome-effects-array'
import type { ContentFormCtx } from '../../../../lib/forms/registry/content-form-registry'
import {
  MONSTER_SAVE_FAILED_EFFECTS_PATH,
  MONSTER_SAVE_OUTCOMES_PATH,
  MONSTER_SAVE_SUCCESS_EFFECTS_PATH,
} from './monster-action-save-outcomes'

export function monsterSaveOutcomeEffectsFields(options: {
  ctx: ContentFormCtx
  namePrefix: string
  arrayName: string
  precedingEffectsPath?: string
  libraryPath?: string
  outcomesPath?: string
  successEffectsPath?: string
  outcomeRole?: 'failed' | 'success'
}): FormItem[] {
  const libraryPath =
    options.libraryPath ??
    (options.namePrefix ? `${options.namePrefix}.resolution.effects` : 'resolution.effects')
  const listPath = options.namePrefix
    ? `${options.namePrefix}.${options.arrayName}`
    : options.arrayName
  const successPath =
    options.successEffectsPath ??
    (options.namePrefix
      ? `${options.namePrefix}.${MONSTER_SAVE_SUCCESS_EFFECTS_PATH}`
      : MONSTER_SAVE_SUCCESS_EFFECTS_PATH)
  const outcomesPath =
    options.outcomesPath ??
    (options.namePrefix
      ? `${options.namePrefix}.${MONSTER_SAVE_OUTCOMES_PATH}`
      : 'resolution.outcomes')
  const failedEffects =
    options.outcomeRole === 'failed' ||
    (options.outcomeRole === undefined && options.arrayName === MONSTER_SAVE_FAILED_EFFECTS_PATH)
  const successEffects =
    options.outcomeRole === 'success' ||
    (options.outcomeRole === undefined && options.arrayName === MONSTER_SAVE_SUCCESS_EFFECTS_PATH)
  const references = failedEffects
    ? { role: 'owner' as const, linked: [{ path: successPath, amount: 'none' as const }] }
    : successEffects
      ? { role: 'linked' as const, amounts: ['none', 'half', 'full'] as const }
      : { role: 'none' as const }

  return [
    resolutionOutcomeEffectsArray({
      ctx: options.ctx,
      name: options.arrayName,
      listPath,
      libraryPath,
      outcomesPath: failedEffects ? outcomesPath : undefined,
      inlineKinds: ['condition', 'note'],
      references,
      precedingEffectsPath: options.precedingEffectsPath,
    }),
  ]
}
