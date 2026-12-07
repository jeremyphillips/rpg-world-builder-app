'use client'

import { TextField } from '../../../components/ui/text-field'
import { TextControlAdapter } from '../control-adapters/text-control-adapter.client'
import { buildFieldShellProps } from '../field-shell-props.lib'
import { LeafOptionalDisclosureField } from '../presence/leaf-optional-disclosure-field.client'
import { resolveOptionalDisclosureOpenControlFeedback } from '../optional-disclosure/optional-disclosure-open-control-feedback.lib'
import type { RenderArgs } from '../field-renderer-adapters.client'
import type { FieldValidationProps } from '../../../components/ui/field-validation-props'

const bothSizes = { sizes: 'both', label: 'visible' } as const

function shellForText(args: RenderArgs<'text'>, validation: FieldValidationProps) {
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

export function TextFieldRegistryRenderer({
  config,
  field,
  leafOptionalDisclosure,
  ...args
}: RenderArgs<'text'>) {
  const validation = { error: args.error, invalid: args.invalid, describedBy: args.describedBy }
  const shell = shellForText({ config, field, leafOptionalDisclosure, ...args }, validation)

  if (leafOptionalDisclosure) {
    return (
      <LeafOptionalDisclosureField
        config={config}
        binding={leafOptionalDisclosure}
        {...shell}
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
            <TextControlAdapter
              ref={field.ref}
              id={args.id}
              label={config.label}
              aria-label={config.label}
              presentationSize={args.presentationSize}
              controlSize={args.controlSize}
              placeholder={config.placeholder}
              disabled={config.disabled}
              type={config.inputType}
              autoComplete={config.autoComplete}
              invalid={feedback.controlInvalid}
              describedBy={feedback.controlDescribedBy}
              value={typeof field.value === 'string' ? field.value : ''}
              onChange={field.onChange}
              onBlur={field.onBlur}
            />
          )
        }}
      />
    )
  }

  return (
    <TextField
      {...shell}
      type={config.inputType}
      placeholder={config.placeholder}
      autoComplete={config.autoComplete}
      trailingAction={config.trailingAction}
      ref={field.ref}
      value={field.value ?? ''}
      onChange={field.onChange}
      onBlur={field.onBlur}
    />
  )
}
