'use client'

import * as React from 'react'
import { useController, useFormContext } from 'react-hook-form'

import { useDependsOnValues } from '../config/form-depends-on.client'
import { optionalDisclosureDependsOnPaths } from '../config/optional-disclosure-config.lib'
import { assertOptionalDisclosureFieldConfig } from '../config/optional-disclosure-config.lib'
import { useFieldErrorPresentation } from '../context/array-item-presentation.context'
import { fieldDefaultValue, resolveFieldConfigBoundNames, type FieldConfig } from '../field-config'
import { resolveFieldLabelVisibility } from '../form-heading.lib'
import { buildFieldShellProps } from './field-shell-props.lib'
import type { ResolvedFieldRender } from './field-resolved-render.types'
import { FieldPresenceProvider } from './presence/field-presence-context.client'
import type { RegistryFieldRegistration } from './field-renderer-adapters.client'
import type { FieldRegistration, RegisteredFieldChrome } from './presence/field-presence.types'
import {
  readOptionalDisclosure,
  resolveLeafPresenceFrame,
} from './presence/resolve-leaf-presence-frame'
import { useLateBaselineRegistration } from '../session/form-session-baseline.client'
import { useProgressiveFieldBinding } from '../session/use-progressive-field-binding.client'
import { useValueCommands } from './presence/use-value-commands.client'

const bothSizes = { sizes: 'both', label: 'visible' } as const

function disclosurePaths(config: FieldConfig): readonly string[] {
  if (!('optionalDisclosure' in config) || !config.optionalDisclosure) return []
  return optionalDisclosureDependsOnPaths(config.optionalDisclosure)
}

function gatePaths(config: FieldConfig): readonly string[] {
  if (!('optionalDisclosure' in config) || !config.optionalDisclosure?.addGate) return []
  return config.optionalDisclosure.addGate.dependsOn
}

/**
 * Binder body shared by `StandardFieldRenderer` and the extension proof.
 * One controller for the life of the field. Collapse writes through `onChange`.
 */
export function RegisteredField<TControl>({
  registration,
  resolved,
}: {
  registration: FieldRegistration<TControl>
  resolved: ResolvedFieldRender
}): React.ReactElement {
  const renderConfig = resolved.config
  const { getValues } = useFormContext()
  const authoredDefault = fieldDefaultValue(resolved.authored)
  useLateBaselineRegistration(resolved.fullName, authoredDefault)
  const retainedValue =
    renderConfig.shouldUnregister === false ? getValues(resolved.fullName) : undefined
  const { field, fieldState } = useController({
    name: resolved.fullName,
    defaultValue: retainedValue !== undefined ? retainedValue : authoredDefault,
    ...(renderConfig.shouldUnregister === undefined
      ? {}
      : { shouldUnregister: renderConfig.shouldUnregister }),
  })
  const boundPaths = React.useMemo(
    () =>
      resolveFieldConfigBoundNames(renderConfig).map((name) =>
        resolved.namePrefix ? `${resolved.namePrefix}.${name}` : name,
      ),
    [resolved.namePrefix, renderConfig],
  )
  const progressiveField = useProgressiveFieldBinding({
    field,
    renderConfig,
    fullName: resolved.fullName,
    namePrefix: resolved.namePrefix,
    boundPaths,
    commitPhase: registration.commitPhase,
  })
  const validation = useFieldErrorPresentation(fieldState.error?.message, resolved.fullName)
  assertOptionalDisclosureFieldConfig(resolved.authored)
  const labelVisibility = resolveFieldLabelVisibility(renderConfig)
  const binding = registration.value(renderConfig)
  const disclosureEnabled = registration.disclosureEnabled?.(renderConfig) ?? true
  const disclosure = readOptionalDisclosure(renderConfig, disclosureEnabled)
  const dependencyValues = useDependsOnValues(disclosurePaths(renderConfig), resolved.namePrefix)
  const gateValues = useDependsOnValues(gatePaths(renderConfig), resolved.namePrefix)
  const revisionPaths = registration.revisionDependsOn?.(renderConfig) ?? []
  const revisionDrivers = useDependsOnValues(revisionPaths, resolved.namePrefix)
  const revision = React.useMemo(
    () => (revisionPaths.length > 0 ? JSON.stringify(revisionDrivers) : undefined),
    [revisionDrivers, revisionPaths.length],
  )
  const commands = useValueCommands(progressiveField, binding, {
    disclosure,
    dependencyValues,
  })
  const frame = resolveLeafPresenceFrame({
    disclosure,
    label: renderConfig.label,
    commands,
    dependencyValues,
    gateValues,
    binding,
    fullName: resolved.fullName,
    revision,
  })
  const control = registration.projectControl(renderConfig)
  const shell = buildFieldShellProps(
    {
      config: renderConfig,
      id: resolved.id,
      hint: resolved.hint,
      hintPosition: resolved.hintPosition,
      presentationSize: resolved.presentationSize,
      controlSize: resolved.controlSize,
    },
    validation,
    bothSizes,
  )
  const chrome: RegisteredFieldChrome = {
    id: resolved.id,
    shell: { ...shell, labelVisibility },
    field: progressiveField,
    presentationSize: resolved.presentationSize,
    controlSize: resolved.controlSize,
    namePrefix: resolved.namePrefix,
    hintIcon: resolved.hintIcon,
    resolvedSuggestions: resolved.resolvedSuggestions,
    config: renderConfig,
  }

  const Render = registration.render as React.ComponentType<
    { control: TControl } & RegisteredFieldChrome
  >

  return (
    <FieldPresenceProvider value={frame}>
      <Render control={control} {...chrome} />
    </FieldPresenceProvider>
  )
}

/** @deprecated Use {@link RegisteredField} as a component. */
export function renderRegisteredField<TControl>(
  registration: FieldRegistration<TControl>,
  resolved: ResolvedFieldRender,
): React.ReactElement {
  return (
    <RegisteredField
      registration={registration as unknown as RegistryFieldRegistration}
      resolved={resolved}
    />
  )
}
