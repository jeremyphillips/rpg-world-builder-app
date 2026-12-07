'use client'

import { useWatch } from 'react-hook-form'

import { FormField } from '../../../components/ui/form-field'
import { NumberField } from '../../../components/ui/number-field'
import { NumberStepperControlAdapter } from '../control-adapters/number-stepper-control-adapter.client'
import { buildFieldShellProps } from '../field-shell-props.lib'
import { LeafOptionalDisclosureField } from '../presence/leaf-optional-disclosure-field.client'
import { resolveOptionalDisclosureOpenControlFeedback } from '../optional-disclosure/optional-disclosure-open-control-feedback.lib'
import type { RenderArgs } from '../field-renderer-adapters.client'
import type { FieldValidationProps } from '../../../components/ui/field-validation-props'
import { resolveFieldConfigPrimaryName } from '../../field-config'

const bothSizes = { sizes: 'both', label: 'visible' } as const

function parseNumber(raw: string): number | undefined {
  if (raw.trim() === '') return undefined
  const parsed = Number(raw)
  return Number.isNaN(parsed) ? undefined : parsed
}

function shellForNumber(args: RenderArgs<'number'>, validation: FieldValidationProps) {
  return buildFieldShellProps(
    {
      config: args.config,
      id: args.id,
      hint: args.hint,
      hintPosition: args.hintPosition,
      presentationSize: args.presentationSize,
      controlSize: args.controlSize,
    },
    validation,
    bothSizes,
  )
}

export function NumberStepperFieldRegistryRenderer({
  config,
  field,
  hintIcon,
  leafOptionalDisclosure,
  ...args
}: RenderArgs<'number'>) {
  const validation = { error: args.error, invalid: args.invalid, describedBy: args.describedBy }
  const fullName = args.namePrefix
    ? `${args.namePrefix}.${resolveFieldConfigPrimaryName(config)}`
    : resolveFieldConfigPrimaryName(config)
  const watchedValue = useWatch({ name: fullName })

  if (config.control !== 'stepper') {
    return (
      <NumberField
        {...shellForNumber(
          { config, field, hintIcon, leafOptionalDisclosure, ...args },
          validation,
        )}
        inputWidth={config.inputWidth}
        placeholder={config.placeholder}
        step={config.step}
        stepperMin={config.min}
        stepperMax={config.max}
        digits={config.digits}
        labelPosition={config.labelPosition}
        ref={field.ref}
        value={field.value ?? ''}
        onChange={(event) => field.onChange(parseNumber(event.target.value))}
        onBlur={field.onBlur}
      />
    )
  }

  const shell = shellForNumber(
    { config, field, hintIcon, leafOptionalDisclosure, ...args },
    validation,
  )

  if (leafOptionalDisclosure) {
    return (
      <LeafOptionalDisclosureField
        config={config}
        binding={leafOptionalDisclosure}
        {...shell}
        labelPosition={config.labelPosition}
        renderControl={({ presence }) => {
          const feedback = resolveOptionalDisclosureOpenControlFeedback({
            open: presence.open,
            controlId: args.id,
            error: args.error,
            invalid: args.invalid,
            hint: args.hint,
            hintPosition: args.hintPosition,
            describedBy: args.describedBy,
          })
          return (
            <NumberStepperControlAdapter
              id={args.id}
              fieldValue={watchedValue}
              controlSize={args.controlSize}
              disabled={config.disabled}
              invalid={feedback.controlInvalid}
              describedBy={feedback.controlDescribedBy}
              stepperLabel={config.label}
              emptySeed={config.emptySeed}
              min={config.min}
              max={config.max}
              step={config.step}
              digits={config.digits}
              defaultValue={config.defaultValue}
              onChange={field.onChange}
              onBlur={field.onBlur}
            />
          )
        }}
      />
    )
  }

  return (
    <FormField {...shell} labelPosition={config.labelPosition} hintIcon={hintIcon}>
      <NumberStepperControlAdapter
        id={args.id}
        fieldValue={field.value}
        controlSize={args.controlSize}
        disabled={config.disabled}
        invalid={validation.invalid}
        describedBy={validation.describedBy}
        stepperLabel={config.label}
        emptySeed={config.emptySeed}
        min={config.min}
        max={config.max}
        step={config.step}
        digits={config.digits}
        defaultValue={config.defaultValue}
        onChange={field.onChange}
        onBlur={field.onBlur}
      />
    </FormField>
  )
}
