'use client'

import * as React from 'react'

import { FormField } from '../anatomy/form-field'
import { FileDropzone, type FileDropzoneProps } from '../../media/file-dropzone.client'
import type { FieldSize } from '../anatomy/field.client'
import type { FieldWidth } from '../anatomy/field-control.variants'
import type { FieldHintPosition } from '../anatomy/field.variants'

import type { FieldChromeProps } from '../anatomy/field-chrome.variants'
import type { FieldValidationProps } from '../anatomy/field-validation-props'
import type { FieldLabelPresentationProps } from '../anatomy/field-label-props'

export interface FileFieldProps
  extends FileDropzoneProps, FieldValidationProps, FieldChromeProps, FieldLabelPresentationProps {
  id: string
  hint?: string
  hintPosition?: FieldHintPosition
  info?: React.ReactNode
  required?: boolean
  width?: FieldWidth
  size?: FieldSize
}

/**
 * A labelled file drop zone: `FormField` shim bound to a `FileDropzone`.
 * The compound `Field` injects `id`, `aria-describedby`, and `aria-invalid`
 * into the dropzone automatically.
 *
 * Use this for RHF-free forms (plain `useState` or `useForm` + `Controller`).
 * For the schema-driven `<Form>` renderer, use `type: 'file'` in the fields
 * config instead — it renders this component internally.
 */
export function FileField({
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
  chrome,
  ...dropzoneProps
}: FileFieldProps) {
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
      chrome={chrome}
    >
      <FileDropzone {...dropzoneProps} />
    </FormField>
  )
}
