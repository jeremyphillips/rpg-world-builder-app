import * as React from 'react'

import { FormField } from '../anatomy/form-field'
import type { Input } from '../primitives/input/input.client'
import { TextFieldTrailingAction } from './text-field-trailing-action.client'
import { TextControlAdapter } from '../../../form/renderers/control-adapters/text-control-adapter.client'
import type { FieldSize } from '../anatomy/field.client'
import type { FieldWidth } from '../anatomy/field-control.variants'
import type { FieldHintPosition } from '../anatomy/field.variants'

import type { FieldChromeProps } from '../anatomy/field-chrome.variants'
import type { FieldValidationProps } from '../anatomy/field-validation-props'
import type { FieldLabelPresentationProps } from '../anatomy/field-label-props'
import type { TrailingFieldActionConfig } from '../../../form/field-config/field-base.types'

export interface TextFieldProps
  extends
    Omit<React.ComponentProps<typeof Input>, 'id'>,
    FieldValidationProps,
    FieldChromeProps,
    FieldLabelPresentationProps {
  id: string
  hint?: string
  hintPosition?: FieldHintPosition
  info?: React.ReactNode
  required?: boolean
  width?: FieldWidth
  size?: FieldSize
  controlSize?: FieldSize
  trailingAction?: TrailingFieldActionConfig
  labelActions?: React.ReactNode
}

/**
 * A labelled text input: the `FormField` shim bound to an `Input`. The compound
 * `Field` injects `id`, `aria-describedby`, and `aria-invalid` into the input,
 * and the ref forwards through so `react-hook-form`'s `register` works when
 * spread onto it.
 */
export const TextField = React.forwardRef<HTMLInputElement, TextFieldProps>((props, ref) => {
  const {
    id,
    label,
    labelVisibility,
    error,
    invalid,
    describedBy,
    hint,
    hintPosition,
    info,
    required,
    width,
    size = 'md',
    controlSize,
    chrome,
    trailingAction,
    labelActions,
    disabled,
    type,
    ...inputProps
  } = props

  if (trailingAction) {
    return (
      <TextFieldTrailingAction
        ref={ref}
        id={id}
        label={label}
        error={error}
        invalid={invalid}
        describedBy={describedBy}
        hint={hint}
        hintPosition={hintPosition}
        info={info}
        required={required}
        width={width}
        size={size}
        controlSize={controlSize}
        chrome={chrome}
        trailingAction={trailingAction}
        disabled={disabled}
        type={type}
        inputProps={inputProps}
      />
    )
  }

  return (
    <FormField
      id={id}
      label={label}
      labelActions={labelActions}
      labelVisibility={labelVisibility}
      error={error}
      invalid={invalid}
      describedBy={describedBy}
      hint={hint}
      hintPosition={hintPosition}
      info={info}
      required={required}
      width={width}
      size={size}
      controlSize={controlSize}
      chrome={chrome}
    >
      <TextControlAdapter
        ref={ref}
        id={id}
        label={label}
        presentationSize={size}
        controlSize={controlSize}
        invalid={invalid}
        describedBy={describedBy}
        disabled={disabled}
        type={type}
        {...inputProps}
      />
    </FormField>
  )
})
TextField.displayName = 'TextField'
