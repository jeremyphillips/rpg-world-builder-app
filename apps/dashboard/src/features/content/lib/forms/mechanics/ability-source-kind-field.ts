import {
  SAVE_METHOD_DC_SOURCE_KIND_IDS,
  getSaveMethodDcSourceKindLabel,
  type SaveMethodDcSourceKind,
} from '@rpg/contracts'
import type {
  FieldAssignOnValueChange,
  FieldConfig,
  FieldOption,
  SelectFieldConfig,
} from '@rpg/ui/form'

/** Canonical save method DC source kinds on `method.dcSource`. */
export function buildSaveMethodDcSourceKindOptions(
  modes: readonly SaveMethodDcSourceKind[] = SAVE_METHOD_DC_SOURCE_KIND_IDS,
): FieldOption[] {
  return modes.map((kind) => ({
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
  options = buildSaveMethodDcSourceKindOptions(),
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
