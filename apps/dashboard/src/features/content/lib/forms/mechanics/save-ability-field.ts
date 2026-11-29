import { ABILITY_IDS, getAbilityLabel } from '@rpg/contracts'
import type { FieldConfig, FieldOption, FieldVisibility } from '@rpg/ui/form'

import { SAVING_THROW_ABILITY_HINT, SAVING_THROW_ABILITY_LABEL } from './saving-throw-field-copy'

/** Single SSOT for ability select options across save, resolution, and trait authoring. */
export function buildAbilitySelectOptions(): FieldOption[] {
  return ABILITY_IDS.map((id) => ({ value: id, label: getAbilityLabel(id) }))
}

/** @deprecated Use `buildAbilitySelectOptions`. */
export const buildSaveAbilityFieldOptions = buildAbilitySelectOptions

export type SaveAbilityFieldOptions = {
  name: string
  label?: string
  hint?: string
  placeholder?: string
  width?: FieldConfig['width']
  required?: boolean
  visibility?: FieldVisibility
}

/** Shared save-ability select — callers own the field path (`savingThrow.ability`, `save.saveAbility`, …). */
export function saveAbilityField({
  name,
  label = SAVING_THROW_ABILITY_LABEL,
  hint = SAVING_THROW_ABILITY_HINT,
  placeholder = 'Choose',
  width = '1/2',
  required = true,
  visibility,
}: SaveAbilityFieldOptions): FieldConfig {
  return {
    type: 'select',
    name,
    label,
    placeholder,
    options: buildAbilitySelectOptions(),
    width,
    hint,
    ...(required ? { required: true as const } : {}),
    ...(visibility ? { visibility } : {}),
  }
}
