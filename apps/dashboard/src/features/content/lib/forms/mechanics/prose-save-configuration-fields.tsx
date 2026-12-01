import type { FormItem } from '@rpg/ui/form'

import { saveAbilityField } from './save-ability-field'
import { saveDcSourceFields } from './save-dc-source-fields'
import { SAVING_THROW_CONFIGURATION_LEGEND } from './saving-throw-field-copy'

export function proseSaveConfigurationFields(input: {
  methodPrefix: string
  currentActionId: string
}): FormItem {
  return {
    kind: 'group',
    headingScale: 'subsection',
    heading: { label: SAVING_THROW_CONFIGURATION_LEGEND },
    separator: 'subtle',
    fields: [
      saveAbilityField({ name: `${input.methodPrefix}.ability`, width: 'full' }),
      ...saveDcSourceFields({
        methodPrefix: input.methodPrefix,
        currentActionId: input.currentActionId,
      }),
    ],
  }
}
