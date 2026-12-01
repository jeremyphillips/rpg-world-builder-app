import type { FormItem } from '@rpg/ui/form'

import { envelopeSaveDcDependent } from './envelope-save-configuration-fields'

/** Locked-sentence aura traits — DC source only; save ability stays on the preset template. */
export function lockedSentenceSaveDcFields(input: {
  methodPrefix: string
  currentActionId?: string
}): FormItem[] {
  return envelopeSaveDcDependent({
    methodPrefix: input.methodPrefix,
    currentActionId: input.currentActionId ?? '',
    abilityLabel: 'DC ability',
    proficiencyLabel: 'Include proficiency in DC',
  })
}
