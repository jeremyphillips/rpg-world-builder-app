'use client'

import * as React from 'react'
import { useController, useFormContext, useFormState } from 'react-hook-form'

import {
  applyFieldAssignOnValueChange,
  resolveAssignOnValueChangeSiblingPath,
} from '../config/field-assign-on-value-change.lib'
import { useDependsOnValues } from '../config/form-depends-on.client'
import { optionalDisclosureDependsOnPaths } from '../config/optional-disclosure-config.lib'
import { assertOptionalDisclosureFieldConfig } from '../config/optional-disclosure-config.lib'
import { useFieldErrorPresentation } from '../context/array-item-presentation.context'
import { useFormUiContext } from '../context/form-ui.context'
import { isPathRevealed } from '../errors/resolve-field-error-presentation.lib'
import { fieldDefaultValue, resolveFieldConfigBoundNames, type FieldConfig } from '../field-config'
import { resolveFieldLabelVisibility } from '../form-heading.lib'
import { buildFieldShellProps } from './field-shell-props.lib'
import type { ResolvedFieldRender } from './field-resolved-render.types'
import { FieldPresenceProvider } from './presence/field-presence-context.client'
import type { FieldRegistration, RegisteredFieldChrome } from './presence/field-presence.types'
import {
  readOptionalDisclosure,
  resolveLeafPresenceFrame,
} from './presence/resolve-leaf-presence-frame'
import { useLateBaselineRegistration } from '../session/form-session-baseline.client'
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
export function renderRegisteredField<TControl>(
  registration: FieldRegistration<TControl>,
  resolved: ResolvedFieldRender,
): React.ReactElement {
  const renderConfig = resolved.config
  const { getFieldState, getValues, setValue, trigger, unregister } = useFormContext()
  const { markFieldsRevealed, validationSessionRevealedPaths } = useFormUiContext()
  const authoredDefault = fieldDefaultValue(resolved.authored)
  useLateBaselineRegistration(resolved.fullName, authoredDefault)
  const retainedValue =
    renderConfig.shouldUnregister === false ? getValues(resolved.fullName) : undefined
  const { field } = useController({
    name: resolved.fullName,
    defaultValue: retainedValue !== undefined ? retainedValue : authoredDefault,
    ...(renderConfig.shouldUnregister === undefined
      ? {}
      : { shouldUnregister: renderConfig.shouldUnregister }),
  })
  const formState = useFormState({ name: resolved.fullName, exact: true })
  const boundPaths = React.useMemo(
    () =>
      resolveFieldConfigBoundNames(renderConfig).map((name) =>
        resolved.namePrefix ? `${resolved.namePrefix}.${name}` : name,
      ),
    [resolved.namePrefix, renderConfig],
  )
  const runFieldTrigger = React.useCallback(() => {
    markFieldsRevealed(boundPaths)
    void trigger(boundPaths.length === 1 ? boundPaths[0]! : boundPaths, { shouldFocus: false })
  }, [boundPaths, markFieldsRevealed, trigger])
  const progressiveField = {
    ...field,
    onBlur: () => {
      field.onBlur()
      runFieldTrigger()
    },
    onChange: (value: Parameters<typeof field.onChange>[0]) => {
      const assign = renderConfig.assignOnValueChange
      const siblingPath = assign
        ? resolveAssignOnValueChangeSiblingPath(resolved.namePrefix, assign.siblingName)
        : undefined
      const siblingBeforeChange = siblingPath ? getValues(siblingPath) : undefined
      field.onChange(value)
      applyFieldAssignOnValueChange(assign, {
        namePrefix: resolved.namePrefix,
        getValues,
        setValue,
        unregister,
        nextValue: value,
        siblingBeforeChange,
      })
      const pathCommitted = boundPaths.some((path) =>
        isPathRevealed(path, validationSessionRevealedPaths),
      )
      if (getFieldState(resolved.fullName, formState).isTouched || pathCommitted) {
        runFieldTrigger()
      }
    },
  }
  const validation = useFieldErrorPresentation(undefined, resolved.fullName)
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

  return (
    <FieldPresenceProvider value={frame}>
      {registration.render({ control, ...chrome })}
    </FieldPresenceProvider>
  )
}
