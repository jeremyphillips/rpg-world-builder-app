'use client'

import * as React from 'react'

import { Input } from '../../../components/field/primitives/input/input.client'
import type { FieldSize } from '../../../components/field/anatomy/field.client'
import { usePrimitiveControlSize } from '../../../components/field/anatomy/field-primitive-control-size.client'
import { TextFieldTrailingAction } from '../../../components/field/text-field/text-field-trailing-action.client'
import type { TrailingFieldActionConfig } from '../../field-config/field-base.types'

export type TextControlAdapterProps = Omit<
  React.ComponentProps<typeof Input>,
  'id' | 'size' | 'ref'
> & {
  id: string
  controlSize?: FieldSize
  trailingAction?: TrailingFieldActionConfig
  invalid?: boolean
  describedBy?: string
  /** Shell label — required when `trailingAction` mounts the trailing-action layout. */
  label?: string
  /** Presentation size for trailing-action chrome only. */
  presentationSize?: FieldSize
}

/**
 * Interactive text control only — no `FormField` / `FieldLayout`.
 * Must not read optional disclosure or presence state.
 */
export const TextControlAdapter = React.forwardRef<HTMLInputElement, TextControlAdapterProps>(
  (
    {
      id,
      controlSize,
      trailingAction,
      invalid,
      describedBy,
      label = '',
      presentationSize = 'md',
      disabled,
      type,
      ...inputProps
    },
    ref,
  ) => {
    const resolvedControlSize = usePrimitiveControlSize(controlSize ?? presentationSize)

    if (trailingAction) {
      return (
        <TextFieldTrailingAction
          ref={ref}
          id={id}
          label={label}
          invalid={invalid}
          describedBy={describedBy}
          size={presentationSize}
          controlSize={controlSize}
          trailingAction={trailingAction}
          disabled={disabled}
          type={type}
          inputProps={inputProps}
        />
      )
    }

    return (
      <Input
        ref={ref}
        id={id}
        size={resolvedControlSize}
        disabled={disabled}
        type={type}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        {...inputProps}
      />
    )
  },
)
TextControlAdapter.displayName = 'TextControlAdapter'
