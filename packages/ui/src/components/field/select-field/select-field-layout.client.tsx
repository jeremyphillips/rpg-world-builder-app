'use client'

import type { ReactElement, ReactNode } from 'react'

import type { FieldSize } from '../anatomy/field.client'
import { FormField } from '../anatomy/form-field'
import type { FieldChrome } from '../anatomy/field-chrome.variants'
import type { FieldWidth } from '../anatomy/field-control.variants'
import type { FieldHintPosition } from '../anatomy/field.variants'
import type { FieldValidationProps } from '../anatomy/field-validation-props'
import type { FieldLabelVisibility } from '../../../form/form-heading.lib'

export type SelectFieldLayoutSharedProps = FieldValidationProps & {
  id: string
  label: string
  labelVisibility?: FieldLabelVisibility
  hint?: string
  hintPosition?: FieldHintPosition
  info?: ReactNode
  required?: boolean
  width?: FieldWidth
  size: FieldSize
  controlSize?: FieldSize
  chrome?: FieldChrome
  control: ReactElement | ReactNode
}

export function SelectFieldSettingsLayout({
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
  size,
  controlSize,
  chrome,
  control,
}: SelectFieldLayoutSharedProps) {
  return (
    <FormField
      id={id}
      label={label}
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
      labelPosition="settings"
      chrome={chrome}
    >
      {control as ReactElement}
    </FormField>
  )
}

export function SelectFieldInlineLayout({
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
  size,
  controlSize,
  chrome,
  control,
}: SelectFieldLayoutSharedProps) {
  return (
    <FormField
      id={id}
      label={label}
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
      labelPosition="inline"
      chrome={chrome}
      wrapControl={false}
    >
      {control as ReactElement}
    </FormField>
  )
}

export function SelectFieldDefaultLayout({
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
  size,
  controlSize,
  chrome,
  control,
}: SelectFieldLayoutSharedProps) {
  return (
    <FormField
      id={id}
      label={label}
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
      wrapControl={false}
    >
      {control as ReactElement}
    </FormField>
  )
}
