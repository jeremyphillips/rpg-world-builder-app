import * as React from 'react'

import { cn } from '../../../lib/utils'
import { FormField } from '../anatomy/form-field'
import { NumberInput, type NumberInputProps } from '../primitives/number-input/number-input.client'
import { fieldWidthVariants } from '../anatomy/field-control.variants'
import type { FieldSize } from '../anatomy/field.client'
import type { FieldWidth } from '../anatomy/field-control.variants'
import type { FieldHintPosition, FieldLabelPosition } from '../anatomy/field.variants'

import type { FieldChromeProps } from '../anatomy/field-chrome.variants'
import type { FieldValidationProps } from '../anatomy/field-validation-props'
import type { FieldLabelPresentationProps } from '../anatomy/field-label-props'

export interface NumberFieldProps
  extends
    Omit<NumberInputProps, 'id'>,
    FieldValidationProps,
    FieldChromeProps,
    FieldLabelPresentationProps {
  id: string
  hint?: string
  hintPosition?: FieldHintPosition
  info?: React.ReactNode
  required?: boolean
  /** Container layout width. Defaults to `full`. */
  width?: FieldWidth
  size?: FieldSize
  controlSize?: FieldSize
  /** `above` (default) — label over control. `settings` — label + hint left, control right. */
  labelPosition?: FieldLabelPosition
  /**
   * Max-width applied directly to the `<input>` element, independent of the
   * container's layout `width`. Use intrinsic tokens (`xs`–`xl`, `auto`).
   */
  inputWidth?: FieldWidth
}

/** Labelled numeric input. Container fills available space by default; use `inputWidth` to cap the input element itself. */
export const NumberField = React.forwardRef<HTMLInputElement, NumberFieldProps>(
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
      width = 'full',
      inputWidth,
      size = 'md',
      controlSize,
      labelPosition,
      chrome,
      className,
      ...inputProps
    },
    ref,
  ) => {
    const resolvedControlSize = controlSize ?? size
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
        labelPosition={labelPosition}
        chrome={chrome}
      >
        <NumberInput
          ref={ref}
          id={id}
          size={resolvedControlSize}
          className={cn(
            inputWidth ? fieldWidthVariants({ width: inputWidth }) : undefined,
            className,
          )}
          {...inputProps}
        />
      </FormField>
    )
  },
)
NumberField.displayName = 'NumberField'
