'use client'

import { useMemo } from 'react'
import { useController } from 'react-hook-form'

import { TextSuggestionsField } from '../../../components/ui/text-suggestions-field.client'
import { useFieldErrorPresentation } from '../../context/array-item-presentation.context'
import { fieldDefaultValue, type TextSuggestionsFieldConfig } from '../../field-config'
import { assertOptionalDisclosureFieldConfig } from '../../config/optional-disclosure-config.lib'
import { buildFieldShellProps } from '../field-shell-props.lib'
import type { ResolvedFieldRender } from '../field-resolved-render.types'
import { useDependsOnValues } from '../../config/form-depends-on.client'
import { optionalDisclosureDependsOnPaths } from '../../config/optional-disclosure-config.lib'
import { FieldPresenceProvider } from '../presence/field-presence-context.client'
import { resolveLeafPresenceFrame } from '../presence/resolve-leaf-presence-frame'
import {
  projectTextSuggestionsControl,
  textRegistrationValue,
} from '../presence/standard-control-projections'
import { useValueCommands } from '../presence/use-value-commands.client'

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

  const projected = projectTextSuggestionsControl(config)
  const binding = textRegistrationValue(config)
  const disclosure = config.optionalDisclosure
  const dependencyValues = useDependsOnValues(
    disclosure ? optionalDisclosureDependsOnPaths(disclosure) : [],
    resolved.namePrefix,
  )
  const gateValues = useDependsOnValues(disclosure?.addGate?.dependsOn ?? [], resolved.namePrefix)
  const suggestionDrivers = useDependsOnValues(config.suggestions.dependsOn, resolved.namePrefix)
  const revision = useMemo(() => JSON.stringify(suggestionDrivers), [suggestionDrivers])
  const commands = useValueCommands(
    {
      value: field.value,
      onChange: (value) => {
        field.onChange(value)
      },
    },
    binding,
    { disclosure, dependencyValues },
  )
  const frame = resolveLeafPresenceFrame({
    disclosure,
    label: projected.label,
    commands,
    dependencyValues,
    gateValues,
    binding,
    fullName: resolved.fullName,
    revision,
  })

  return (
    <FieldPresenceProvider value={frame}>
      <TextSuggestionsField
        {...shell}
        suggestions={suggestions}
        placeholder={config.placeholder}
        value={field.value ?? fieldDefaultValue(config)}
        onValueChange={field.onChange}
        onBlur={field.onBlur}
      />
    </FieldPresenceProvider>
  )
}
