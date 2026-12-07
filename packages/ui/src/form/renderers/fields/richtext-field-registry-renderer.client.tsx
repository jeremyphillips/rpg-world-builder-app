'use client'

import { LazyRichTextControlAdapter } from '../control-adapters/lazy-richtext-control-adapter.client'
import { buildFieldShellProps } from '../field-shell-props.lib'
import { LazyFieldSuspense } from '../lazy-field.client'
import { LazyRichTextField } from './lazy-rich-text-field.client'
import { LeafOptionalDisclosureField } from '../presence/leaf-optional-disclosure-field.client'
import { resolveOptionalDisclosureOpenControlFeedback } from '../optional-disclosure/optional-disclosure-open-control-feedback.lib'
import type { RenderArgs } from '../field-renderer-adapters.client'
import type { FieldValidationProps } from '../../../components/ui/field-validation-props'

const bothSizes = { sizes: 'both', label: 'visible' } as const

function shellForRichText(args: RenderArgs<'richtext'>, validation: FieldValidationProps) {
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

export function RichTextFieldRegistryRenderer({
  config,
  field,
  leafOptionalDisclosure,
  ...args
}: RenderArgs<'richtext'>) {
  const validation = { error: args.error, invalid: args.invalid, describedBy: args.describedBy }
  const shell = shellForRichText({ config, field, leafOptionalDisclosure, ...args }, validation)

  if (leafOptionalDisclosure) {
    return (
      <LeafOptionalDisclosureField
        config={config}
        binding={leafOptionalDisclosure}
        {...shell}
        controlBand="content-sized"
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
            <LazyFieldSuspense>
              <LazyRichTextControlAdapter
                id={args.id}
                label={config.label}
                presentationSize={args.presentationSize}
                controlSize={args.controlSize}
                linkable={config.linkable}
                codeBlocks={config.codeBlocks}
                tables={config.tables}
                internalLinkOptions={config.internalLinkOptions}
                contentTypeOptions={config.contentTypeOptions}
                disabled={config.disabled}
                invalid={feedback.controlInvalid}
                describedBy={feedback.controlDescribedBy}
                value={typeof field.value === 'string' ? field.value : ''}
                onChange={field.onChange}
                onBlur={field.onBlur}
              />
            </LazyFieldSuspense>
          )
        }}
      />
    )
  }

  return (
    <LazyFieldSuspense>
      <LazyRichTextField
        {...shell}
        linkable={config.linkable}
        codeBlocks={config.codeBlocks}
        tables={config.tables}
        internalLinkOptions={config.internalLinkOptions}
        contentTypeOptions={config.contentTypeOptions}
        value={field.value ?? ''}
        onChange={field.onChange}
        onBlur={field.onBlur}
      />
    </LazyFieldSuspense>
  )
}
