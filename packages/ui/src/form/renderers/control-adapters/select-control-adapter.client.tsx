'use client'

import type { FieldNoun } from '@rpg/contracts'

import { SelectRootWithClear } from '../../../components/field/select-field/select-field-root-with-clear.client'
import type { FieldSize } from '../../../components/field/anatomy/field.client'
import type { FieldDigits } from '../../../components/field/anatomy/field-digit-metrics'
import type { FieldOption, SelectFieldOptionListItem } from '../../field-config/field-options'
import {
  resolveFieldPlaceholder,
  type FieldPlaceholderPresentation,
} from '../../config/field-placeholder.lib'
import type { SelectLabelPosition } from '../../../components/field/select-field/select-field'

export type SelectControlAdapterProps = {
  id: string
  label: string
  controlSize: FieldSize
  options: SelectFieldOptionListItem[]
  name?: string
  disabled?: boolean
  value: string
  placeholder?: string
  noun?: FieldNoun
  presentation?: FieldPlaceholderPresentation
  digits?: FieldDigits
  sizingLabel?: string
  sizingLabels?: readonly string[]
  labelPosition?: SelectLabelPosition
  clearable?: boolean
  clearAccessibleName?: string
  onClear?: () => void
  onValueChange?: (value: string) => void
  onBlur?: () => void
  onOpenChange?: (open: boolean) => void
  invalid?: boolean
  describedBy?: string
  /**
   * When false, the select sits outside `Field.Root` (open optional disclosure).
   * The trigger receives `id` and aria props directly.
   */
  participatesInFieldRoot?: boolean
}

/**
 * Radix select trigger + list — no labelled field shell.
 * Must not read optional disclosure or presence state.
 */
export function SelectControlAdapter(props: SelectControlAdapterProps) {
  const {
    id,
    label,
    controlSize,
    options,
    name,
    disabled,
    value,
    placeholder,
    noun,
    presentation,
    digits,
    sizingLabel,
    sizingLabels,
    labelPosition,
    clearable,
    clearAccessibleName,
    onClear,
    onValueChange,
    onBlur,
    onOpenChange,
    invalid,
    describedBy,
    participatesInFieldRoot = true,
  } = props

  const resolvedPlaceholder = resolveFieldPlaceholder(
    { label, category: 'choice', noun, digits, presentation },
    placeholder,
  )
  const resolvedValue = value.length > 0 ? value : undefined
  const wrapControl = participatesInFieldRoot && labelPosition !== 'settings'
  const triggerId = participatesInFieldRoot ? (labelPosition === 'settings' ? id : undefined) : id

  return (
    <SelectRootWithClear
      label={label}
      size={controlSize}
      resolvedValue={resolvedValue}
      name={name}
      disabled={disabled}
      clearable={clearable ?? false}
      clearAccessibleName={clearAccessibleName}
      onClear={onClear}
      onValueChange={onValueChange}
      onOpenChange={onOpenChange}
      triggerConfig={{
        id: triggerId,
        size: controlSize,
        digits,
        sizingLabel,
        sizingLabels,
        onBlur,
        placeholder: resolvedPlaceholder,
        wrapControl,
        grouped: false,
        invalid,
        describedBy,
        accessibleName: participatesInFieldRoot ? undefined : label,
      }}
      options={options}
    />
  )
}

export type { FieldOption }
