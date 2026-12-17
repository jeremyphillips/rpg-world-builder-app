'use client'

import type { ReactElement } from 'react'

import { FormField } from '../../../components/field/anatomy/form-field'
import { NumberField } from '../../../components/field/number-field/number-field'
import { NumberStepperControlAdapter } from '../control-adapters/number-stepper-control-adapter.client'
import type { NumberControlProjection } from '../presence/standard-control-projections'
import type { RegisteredFieldChrome } from '../presence/field-presence.types'

function parseNumber(raw: string): number | undefined {
  if (raw.trim() === '') return undefined
  const parsed = Number(raw)
  return Number.isNaN(parsed) ? undefined : parsed
}

export function renderNumberField({
  control,
  shell,
  field,
  hintIcon,
  controlSize,
}: { control: NumberControlProjection } & RegisteredFieldChrome): ReactElement {
  if (control.control !== 'stepper') {
    return (
      <NumberField
        {...shell}
        inputWidth={control.inputWidth}
        placeholder={control.placeholder}
        step={control.step}
        stepperMin={control.min}
        stepperMax={control.max}
        digits={control.digits}
        labelPosition={control.labelPosition}
        ref={field.ref}
        value={field.value ?? ''}
        onChange={(event) => field.onChange(parseNumber(event.target.value))}
        onBlur={field.onBlur}
      />
    )
  }

  return (
    <FormField {...shell} labelPosition={control.labelPosition} hintIcon={hintIcon}>
      <NumberStepperControlAdapter
        id={shell.id}
        fieldValue={field.value}
        controlSize={controlSize}
        disabled={control.disabled}
        invalid={shell.invalid}
        describedBy={shell.describedBy}
        stepperLabel={control.label}
        emptySeed={control.emptySeed}
        min={control.min}
        max={control.max}
        step={control.step}
        digits={control.digits}
        defaultValue={control.defaultValue}
        onChange={field.onChange}
        onBlur={field.onBlur}
      />
    </FormField>
  )
}
