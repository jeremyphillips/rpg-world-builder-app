import { DEFAULT_FIXED_SAVE_DC, SAVE_DC_MAX, SAVE_DC_MIN } from '@rpg/contracts'
import type { FieldConfig, FieldVisibility } from '@rpg/ui/form'

import { SAVING_THROW_FIXED_DC_LABEL } from './saving-throw-field-copy'

export type FixedSaveDcFieldOptions = {
  name: string
  label?: string
  visibility?: FieldVisibility
  required?: boolean
  defaultValue?: number
  digits?: 1 | 2 | 3 | 4 | 5
}

/** Shared fixed save DC number field — bounds match `fixedSaveDcSchema`. */
export function fixedSaveDcField({
  name,
  label = SAVING_THROW_FIXED_DC_LABEL,
  visibility,
  required,
  defaultValue = DEFAULT_FIXED_SAVE_DC,
  digits = 2,
}: FixedSaveDcFieldOptions): FieldConfig {
  return {
    type: 'number',
    name,
    label,
    min: SAVE_DC_MIN,
    max: SAVE_DC_MAX,
    defaultValue,
    digits,
    ...(required ? { required: true as const } : {}),
    ...(visibility ? { visibility } : {}),
  }
}

export function fixedSaveDcVisibleWhen(dcSourceKindFieldName: string): FieldVisibility {
  return {
    dependsOn: [dcSourceKindFieldName],
    visibleWhen: (values) => values[dcSourceKindFieldName] === 'fixed',
  }
}
