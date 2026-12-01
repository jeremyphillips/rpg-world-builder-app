import {
  COMPUTED_ABILITY_SOURCE_KIND_IDS,
  getComputedAbilitySourceKindLabel,
  SAVE_METHOD_DC_SOURCE_KIND_IDS,
  SAVING_THROW_DC_SOURCE_KIND_IDS,
  getSaveMethodDcSourceKindLabel,
  getSavingThrowDcSourceKindLabel,
} from '@rpg/contracts'
import type {
  FieldAssignOnValueChange,
  FieldConfig,
  FieldOption,
  SelectFieldConfig,
} from '@rpg/ui/form'

/** Default ability / spellcasting source kinds for computed DC and attack bonus. */
export function buildComputedAbilitySourceKindOptions(): FieldOption[] {
  return COMPUTED_ABILITY_SOURCE_KIND_IDS.map((kind) => ({
    value: kind,
    label: getComputedAbilitySourceKindLabel(kind),
  }))
}

/** Prose saving-throw DC source kinds (`fixed` | `spellcasting`). */
export function buildSavingThrowDcSourceKindOptions(): FieldOption[] {
  return SAVING_THROW_DC_SOURCE_KIND_IDS.map((kind) => ({
    value: kind,
    label: getSavingThrowDcSourceKindLabel(kind),
  }))
}

/** Canonical save method DC source kinds on `method.dcSource`. */
export function buildSaveMethodDcSourceKindOptions(): FieldOption[] {
  return SAVE_METHOD_DC_SOURCE_KIND_IDS.map((kind) => ({
    value: kind,
    label: getSaveMethodDcSourceKindLabel(kind),
  }))
}

export type AbilitySourceKindFieldOptions = {
  name: string
  label: string
  placeholder?: string
  variant?: 'select' | 'segmentedControl'
  options?: FieldOption[]
  labelVisibility?: FieldConfig['labelVisibility']
  fullWidth?: boolean
  width?: FieldConfig['width']
  required?: boolean
  hint?: SelectFieldConfig['hint']
  assignOnValueChange?: FieldAssignOnValueChange
}

export function abilitySourceKindField({
  name,
  label,
  placeholder = 'Choose',
  variant = 'select',
  options = buildComputedAbilitySourceKindOptions(),
  labelVisibility,
  fullWidth,
  width,
  required,
  hint,
  assignOnValueChange,
}: AbilitySourceKindFieldOptions): FieldConfig {
  const requiredProps = required ? { required: true as const } : {}
  if (variant === 'segmentedControl') {
    return {
      type: 'segmentedControl',
      name,
      label,
      labelVisibility,
      options,
      fullWidth: fullWidth ?? true,
      width,
      ...(assignOnValueChange ? { assignOnValueChange } : {}),
      ...requiredProps,
    }
  }
  return {
    type: 'select',
    name,
    label,
    placeholder,
    options,
    width,
    ...(hint ? { hint } : {}),
    ...(assignOnValueChange ? { assignOnValueChange } : {}),
    ...requiredProps,
  }
}
