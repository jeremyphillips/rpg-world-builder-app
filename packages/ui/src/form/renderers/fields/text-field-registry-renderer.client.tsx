'use client'

import type { ReactElement } from 'react'

import { TextField } from '../../../components/field/text-field/text-field'
import type { TextControlProjection } from '../presence/standard-control-projections'
import type { RegisteredFieldChrome } from '../presence/field-presence.types'

export function renderTextField({
  control,
  shell,
  field,
}: { control: TextControlProjection } & RegisteredFieldChrome): ReactElement {
  const { labelActions, ...shellWithoutLabelActions } = shell

  return (
    <TextField
      {...shellWithoutLabelActions}
      labelActions={labelActions}
      type={control.inputType}
      placeholder={control.placeholder}
      autoComplete={control.autoComplete}
      trailingAction={control.trailingAction}
      aria-label={control.label}
      ref={field.ref}
      value={typeof field.value === 'string' ? field.value : ''}
      onChange={field.onChange}
      onBlur={field.onBlur}
    />
  )
}
