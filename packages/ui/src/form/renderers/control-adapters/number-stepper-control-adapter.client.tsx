'use client'

import type { ComponentProps } from 'react'

import { NumberStepper } from '../../../components/field/primitives/number-stepper/number-stepper.client'
import { useFieldRootContext } from '../../../components/field/anatomy/field.client'
import { resolveNumberStepperSizeFromFieldSize } from '../../../components/field/primitives/number-stepper/number-stepper.variants'
import type { FieldSize } from '../../../components/field/anatomy/field.client'
import { resolveNumberStepperBinding } from './number-stepper-binding.lib'

export type NumberStepperControlAdapterProps = {
  id: string
  fieldValue: unknown
  controlSize: FieldSize
  disabled?: boolean
  invalid?: boolean
  describedBy?: string
  stepperLabel?: string
  emptySeed?: number
  min?: number
  max?: number
  step?: number
  digits?: ComponentProps<typeof NumberStepper>['digits']
  defaultValue?: number
  onChange: (value: number | undefined) => void
  onBlur?: () => void
}

/** Stepper interactive node only — no field shell. */
export function NumberStepperControlAdapter({
  id,
  fieldValue,
  controlSize,
  disabled,
  invalid,
  describedBy,
  stepperLabel,
  emptySeed,
  min,
  max,
  step,
  digits,
  defaultValue,
  onChange,
  onBlur,
}: NumberStepperControlAdapterProps) {
  const fieldRoot = useFieldRootContext('NumberStepperControlAdapter')
  return (
    <NumberStepper
      id={id}
      {...resolveNumberStepperBinding(fieldValue, { defaultValue, min })}
      onChange={onChange}
      emptySeed={emptySeed}
      min={min}
      max={max}
      step={step}
      digits={digits}
      size={resolveNumberStepperSizeFromFieldSize(controlSize)}
      disabled={disabled}
      stepperLabel={stepperLabel}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy ?? fieldRoot.describedBy}
      onBlur={onBlur}
    />
  )
}
