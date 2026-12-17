import * as React from 'react'

import { FormField } from '../anatomy/form-field'
import { TextareaControlAdapter } from '../../../form/renderers/control-adapters/textarea-control-adapter.client'
import type { FieldSize } from '../anatomy/field.client'
import type { FieldWidth } from '../anatomy/field-control.variants'
import type { FieldHintPosition } from '../anatomy/field.variants'

import type { FieldChromeProps } from '../anatomy/field-chrome.variants'
import type { FieldValidationProps } from '../anatomy/field-validation-props'
import type { FieldLabelPresentationProps } from '../anatomy/field-label-props'

export interface TextareaFieldProps
  extends
    Omit<React.ComponentProps<typeof TextareaControlAdapter>, 'id'>,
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
}

/** Labelled multi-line text input bound to the compound `Field`. */
export const TextareaField = React.forwardRef<HTMLTextAreaElement, TextareaFieldProps>(
  (
    {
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
      ...textareaProps
    },
    ref,
  ) => {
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
        controlBand="content-sized"
      >
        <TextareaControlAdapter
          ref={ref}
          id={id}
          presentationSize={size}
          controlSize={controlSize}
          invalid={invalid}
          describedBy={describedBy}
          {...textareaProps}
        />
      </FormField>
    )
  },
)
TextareaField.displayName = 'TextareaField'
