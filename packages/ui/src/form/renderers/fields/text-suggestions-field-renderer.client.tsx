'use client'

import { useController } from 'react-hook-form'

import { TextSuggestionsField } from '../../../components/ui/text-suggestions-field.client'
import { useFieldErrorPresentation } from '../../context/array-item-presentation.context'
import { fieldDefaultValue, type TextSuggestionsFieldConfig } from '../../field-config'
import { assertOptionalDisclosureFieldConfig } from '../../config/optional-disclosure-config.lib'
import { buildFieldShellProps } from '../field-shell-props.lib'
import type { ResolvedFieldRender } from '../field-resolved-render.types'
import { TextSuggestionsControlAdapter } from '../control-adapters/text-suggestions-control-adapter.client'
import { LeafOptionalDisclosureField } from '../presence/leaf-optional-disclosure-field.client'
import { useTextSuggestionsLeafOptionalDisclosureBinding } from '../presence/text-suggestions-field-presence-write-port.client'
import { resolveOptionalDisclosureOpenControlFeedback } from '../optional-disclosure/optional-disclosure-open-control-feedback.lib'

export function TextSuggestionsFieldRenderer({ resolved }: { resolved: ResolvedFieldRender }) {
  const config = resolved.config as TextSuggestionsFieldConfig
  const suggestions = resolved.resolvedSuggestions ?? []
  assertOptionalDisclosureFieldConfig(config)
  return <BoundTextSuggestionsField resolved={resolved} config={config} suggestions={suggestions} />
}

function BoundTextSuggestionsField({
  resolved,
  config,
  suggestions,
}: {
  resolved: ResolvedFieldRender
  config: TextSuggestionsFieldConfig
  suggestions: readonly string[]
}) {
  const { field } = useController({
    name: resolved.fullName,
    defaultValue: fieldDefaultValue(resolved.authored),
  })
  const validation = useFieldErrorPresentation(undefined, resolved.fullName)
  const shell = buildFieldShellProps(
    {
      config,
      id: resolved.id,
      hint: resolved.hint,
      hintPosition: resolved.hintPosition,
      presentationSize: resolved.presentationSize,
      controlSize: resolved.controlSize,
    },
    validation,
    { sizes: 'both', label: 'visible' },
  )

  const leafOptionalDisclosure = useTextSuggestionsLeafOptionalDisclosureBinding(
    resolved.fullName,
    resolved.namePrefix,
    config,
    field,
  )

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
            controlId: resolved.id,
            error: validation.error,
            invalid: validation.invalid,
            hint: resolved.hint,
            hintPosition: resolved.hintPosition,
            describedBy: validation.describedBy,
          })
          return (
            <TextSuggestionsControlAdapter
              id={resolved.id}
              label={config.label}
              controlSize={resolved.controlSize}
              presentationSize={resolved.presentationSize}
              suggestions={suggestions}
              placeholder={config.placeholder}
              disabled={config.disabled}
              value={field.value ?? fieldDefaultValue(config)}
              onValueChange={field.onChange}
              onBlur={field.onBlur}
              invalid={feedback.controlInvalid}
              describedBy={feedback.controlDescribedBy}
            />
          )
        }}
      />
    )
  }

  return (
    <TextSuggestionsField
      {...shell}
      suggestions={suggestions}
      placeholder={config.placeholder}
      value={field.value ?? fieldDefaultValue(config)}
      onValueChange={field.onChange}
      onBlur={field.onBlur}
    />
  )
}
