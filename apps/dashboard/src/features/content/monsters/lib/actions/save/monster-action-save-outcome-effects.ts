import type { FormItem } from '@rpg/ui/form'

import { savingThrowOutcomeEffectsFields } from '../../../../lib/effects/saving-throw-outcome-effects-fields'
import type { ContentFormCtx } from '../../../../lib/forms/registry/content-form-registry'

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
  return savingThrowOutcomeEffectsFields(options)
}
