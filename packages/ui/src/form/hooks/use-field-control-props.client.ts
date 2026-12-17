'use client'

import * as React from 'react'
import { useFormState } from 'react-hook-form'

import { useFieldRootContext, type FieldSize } from '../../components/field/anatomy/field.client'

export const ControlSlotDisabledContext = React.createContext(false)

export type FieldControlA11yProps = {
  id: string
  'aria-describedby'?: string
  'aria-invalid'?: boolean
  'aria-required'?: boolean
  required?: boolean
  disabled: boolean
  controlSize: FieldSize
}

/** A11y and geometry props for widgets rendered inside a control slot's `Field.Root`. */
export function useFieldControlProps(options?: { disabled?: boolean }): FieldControlA11yProps {
  const { controlId, describedBy, hasError, required, controlSize } =
    useFieldRootContext('useFieldControlProps')
  const slotDisabled = React.useContext(ControlSlotDisabledContext)
  const formDisabled = useFormState().disabled
  const disabled = Boolean(options?.disabled) || slotDisabled || Boolean(formDisabled)

  return {
    id: controlId,
    'aria-describedby': describedBy,
    'aria-invalid': hasError || undefined,
    ...(required ? { required: true as const, 'aria-required': true as const } : {}),
    disabled,
    controlSize,
  }
}
