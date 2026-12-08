import { PERSONAL_NAME_COMPONENT_ENTRIES, PERSONAL_NAME_COMPONENTS } from '@rpg/contracts/vocab'
import type { FormItem, GroupConfig } from '@rpg/ui/form'

import { labelsFromEntries } from '@/features/content/equipment/lib/equipment-form-field-helpers'

import { CULTURE_NAMING_PERSONAL_NAME_COMPONENTS_FIELD } from './species-culture-form-schema'

export const PERSONAL_NAME_COMPONENTS_FIELD_LABEL = 'Personal name components'

export const PERSONAL_NAME_COMPONENTS_HINT =
  "Optional parts that may appear in this species' personal names. Given names are included automatically."

const personalNameComponentOptions = PERSONAL_NAME_COMPONENTS.map((value) => ({
  value,
  label: labelsFromEntries(PERSONAL_NAME_COMPONENT_ENTRIES)[value],
}))

export function culturePersonalNameComponentsField({
  disabled = false,
}: {
  disabled?: boolean
} = {}): FormItem {
  const group: GroupConfig = {
    kind: 'group',
    name: CULTURE_NAMING_PERSONAL_NAME_COMPONENTS_FIELD,
    heading: {
      label: PERSONAL_NAME_COMPONENTS_FIELD_LABEL,
    },
    headingScale: 'field',
    optionalDisclosure: {
      intent: 'add',
      actionSubject: 'name components',
      expandWhenPopulated: true,
      clearPaths: [CULTURE_NAMING_PERSONAL_NAME_COMPONENTS_FIELD],
    },
    fields: [
      {
        type: 'chips',
        name: CULTURE_NAMING_PERSONAL_NAME_COMPONENTS_FIELD,
        label: PERSONAL_NAME_COMPONENTS_FIELD_LABEL,
        labelVisibility: 'srOnly',
        hint: PERSONAL_NAME_COMPONENTS_HINT,
        multiple: true,
        disabled,
        options: personalNameComponentOptions,
        chrome: { variant: 'panel' },
      },
    ],
  }
  return group
}
