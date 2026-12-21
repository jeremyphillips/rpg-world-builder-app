import type { ReactNode } from 'react'

import { type FieldSize } from '../anatomy/field.client'
import { resolveFieldAnatomyWidth, type FieldChromeProps } from '../anatomy/field-chrome.variants'
import type { FieldWidth } from '../anatomy/field-control.variants'
import { type FieldHintPosition, type FieldLabelPosition } from '../anatomy/field.variants'
import type { FieldDigits } from '../anatomy/field-digit-metrics'
import {
  type FieldOption,
  type SelectFieldOptionListItem,
} from '../../../form/field-config/field-options'
import type { FieldPlaceholderPresentation } from '../../../form/config/field-placeholder.lib'
import type { FieldNoun } from '@rpg/contracts'
import type { FieldValidationProps } from '../anatomy/field-validation-props'
import type { FieldLabelPresentationProps } from '../anatomy/field-label-props'
import type { FieldLayoutRecommendation } from '../anatomy/field-recommendation.types'
import {
  SelectFieldDefaultLayout,
  SelectFieldInlineLayout,
  SelectFieldSettingsLayout,
  type SelectFieldLayoutSharedProps,
} from './select-field-layout.client'
import { SelectControlAdapter } from '../../../form/renderers/control-adapters/select-control-adapter.client'

export type SelectFieldOption = FieldOption

export type SelectLabelPosition = FieldLabelPosition | 'inline'

export interface SelectFieldProps
  extends FieldValidationProps, FieldChromeProps, FieldLabelPresentationProps {
  id: string
  label: string
  options: SelectFieldOptionListItem[]
  hint?: string
  hintPosition?: FieldHintPosition
  info?: ReactNode
  required?: boolean
  width?: FieldWidth
  size?: FieldSize
  controlSize?: FieldSize
  digits?: FieldDigits
  sizingLabel?: string
  sizingLabels?: readonly string[]
  labelPosition?: SelectLabelPosition
  placeholder?: string
  noun?: FieldNoun
  presentation?: FieldPlaceholderPresentation
  name?: string
  disabled?: boolean
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  onBlur?: () => void
  onOpenChange?: (open: boolean) => void
  clearable?: boolean
  clearAccessibleName?: string
  onClear?: () => void
  recommendation?: FieldLayoutRecommendation | null
}

function buildSelectFieldControl(props: SelectFieldProps) {
  const presentationSize = props.size ?? 'md'
  const controlSize = props.controlSize ?? presentationSize

  return (
    <SelectControlAdapter
      id={props.id}
      label={props.label}
      controlSize={controlSize}
      options={props.options}
      name={props.name}
      disabled={props.disabled}
      value={typeof props.value === 'string' ? props.value : ''}
      placeholder={props.placeholder}
      noun={props.noun}
      presentation={props.presentation}
      digits={props.digits}
      sizingLabel={props.sizingLabel}
      sizingLabels={props.sizingLabels}
      labelPosition={props.labelPosition}
      clearable={props.clearable}
      clearAccessibleName={props.clearAccessibleName}
      onClear={props.onClear}
      onValueChange={props.onValueChange}
      onBlur={props.onBlur}
      onOpenChange={props.onOpenChange}
      invalid={props.invalid}
      describedBy={props.describedBy}
    />
  )
}

/** Labelled Radix Select bound to the compound `Field`. */
export function SelectField(props: SelectFieldProps) {
  const { width, size = 'md', controlSize, labelPosition, chrome } = props

  const rootWidth = resolveFieldAnatomyWidth(width, chrome)
  const control = buildSelectFieldControl(props)

  const layoutProps: SelectFieldLayoutSharedProps = {
    id: props.id,
    label: props.label,
    labelVisibility: props.labelVisibility,
    error: props.error,
    invalid: props.invalid,
    describedBy: props.describedBy,
    hint: props.hint,
    hintPosition: props.hintPosition,
    info: props.info,
    required: props.required,
    width: rootWidth,
    size,
    controlSize,
    chrome,
    control,
    recommendation: props.recommendation,
  }

  if (labelPosition === 'settings') {
    return <SelectFieldSettingsLayout {...layoutProps} />
  }

  if (labelPosition === 'inline') {
    return <SelectFieldInlineLayout {...layoutProps} />
  }

  return <SelectFieldDefaultLayout {...layoutProps} />
}
