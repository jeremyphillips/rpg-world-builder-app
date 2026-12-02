import type { FormItem } from '@rpg/ui/form'

import { savingThrowOutcomeEffectsFields } from '../../../../lib/effects/saving-throw-outcome-effects-fields'
import type { ContentFormCtx } from '../../../../lib/forms/registry/content-form-registry'

export function monsterSaveOutcomeEffectsFields(options: {
  ctx: ContentFormCtx
  arrayName: string
  listPath: string
  libraryPath: string
  outcomesPath: string
  successEffectsPath: string
  precedingEffectsPath?: string
  outcomeRole: 'failed' | 'success' | 'none'
}): FormItem[] {
  return savingThrowOutcomeEffectsFields(options)
}
