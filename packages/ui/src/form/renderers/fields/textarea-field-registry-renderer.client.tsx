'use client'

import type { ReactElement } from 'react'

import { TextareaField } from '../../../components/field/textarea-field/textarea-field'
import type { TextareaControlProjection } from '../presence/standard-control-projections'
import type { RegisteredFieldChrome } from '../presence/field-presence.types'

export function renderTextareaField({
  control,
  shell,
  field,
}: { control: TextareaControlProjection } & RegisteredFieldChrome): ReactElement {
  return (
    <TextareaField
      {...shell}
      placeholder={control.placeholder}
      rows={control.rows}
      ref={field.ref}
      value={typeof field.value === 'string' ? field.value : ''}
      onChange={field.onChange}
      onBlur={field.onBlur}
    />
  )
}
