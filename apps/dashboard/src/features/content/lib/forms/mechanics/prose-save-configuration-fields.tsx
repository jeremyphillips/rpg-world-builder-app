import type { FormItem } from '@rpg/ui/form'
import type { ReactNode } from 'react'

import { saveAbilityField } from './save-ability-field'
import { envelopeSaveDcDependent } from './envelope-save-configuration-fields'
import { SAVING_THROW_CONFIGURATION_LEGEND } from './saving-throw-field-copy'

export function proseSaveConfigurationFields(input: {
  methodPrefix: string
  currentActionId: string
  renderCastingAbility?: () => ReactNode
}): FormItem {
  return {
    kind: 'group',
    headingScale: 'subsection',
    heading: { label: SAVING_THROW_CONFIGURATION_LEGEND },
    separator: 'subtle',
    fields: [
      saveAbilityField({ name: `${input.methodPrefix}.ability`, width: 'full' }),
      ...envelopeSaveDcDependent({
        methodPrefix: input.methodPrefix,
        currentActionId: input.currentActionId,
        renderCastingAbility: input.renderCastingAbility
          ? () => input.renderCastingAbility?.() ?? null
          : undefined,
      }),
    ],
  }
}
