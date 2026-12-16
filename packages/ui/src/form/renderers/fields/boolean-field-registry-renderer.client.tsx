'use client'

import type { ReactElement } from 'react'

import type { BooleanFieldConfig } from '../../field-config'
import type { BooleanControlProjection } from '../presence/standard-control-projections'
import type { RegisteredFieldChrome } from '../presence/field-presence.types'
import { renderBooleanOptionalDisclosureField } from './boolean-optional-disclosure-field.client'
import { SingleCheckboxFieldRenderer } from './single-checkbox-field-renderer.client'

export function renderBooleanField({
  control: _control,
  shell,
  field,
  config,
  presentationSize,
  controlSize,
  id,
}: { control: BooleanControlProjection } & RegisteredFieldChrome): ReactElement {
  const booleanConfig = config as BooleanFieldConfig

  const disclosureField = renderBooleanOptionalDisclosureField({
    config: booleanConfig,
    shell,
    field,
    presentationSize,
    controlSize,
    id,
  })
  if (disclosureField) return disclosureField

  return (
    <SingleCheckboxFieldRenderer
      config={booleanConfig}
      field={field}
      id={id}
      presentationSize={presentationSize}
      controlSize={controlSize}
      hint={shell.hint}
      hintPosition={shell.hintPosition}
      labelVisibility={shell.labelVisibility ?? 'visible'}
      error={shell.error}
      invalid={shell.invalid}
      describedBy={shell.describedBy}
    />
  )
}
