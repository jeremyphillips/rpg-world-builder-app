import type { FormItem } from '@rpg/ui/form'

import { saveDcSourceFields } from './save-dc-source-fields'

/** Locked-sentence aura traits — DC source only; save ability stays on the preset template. */
export function lockedSentenceSaveDcFields(input: {
  methodPrefix: string
  currentActionId?: string
}): FormItem[] {
  return saveDcSourceFields({
    methodPrefix: input.methodPrefix,
    currentActionId: input.currentActionId ?? '',
    abilityReferencePolicy: 'ability-only',
    abilityLabel: 'DC ability',
  })
}
