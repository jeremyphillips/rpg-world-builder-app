'use client'

import * as React from 'react'
import {
  useController,
  useFormContext,
  useWatch,
  type ControllerRenderProps,
  type FieldPath,
  type FieldValues,
} from 'react-hook-form'

import { useDependsOnValues } from '../config/form-depends-on.client'
import { optionalDisclosureDependsOnPaths } from '../config/optional-disclosure-config.lib'
import { assertOptionalDisclosureFieldConfig } from '../config/optional-disclosure-config.lib'
import {
  useFieldErrorPresentation,
  type FieldErrorPresentation,
} from '../context/array-item-presentation.context'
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
import { numberDisclosureEnabled } from './presence/standard-control-projections'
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

function optionalDisclosurePopulated(
  disclosure: NonNullable<ReturnType<typeof readOptionalDisclosure>>,
  binding: ReturnType<FieldRegistration<unknown>['value']>,
  watchedValue: unknown,
): boolean {
  return disclosure.populatedWhen?.(watchedValue) ?? binding.isPopulated(watchedValue)
}

function useRegisteredFieldBoundPaths(renderConfig: FieldConfig, namePrefix?: string) {
  return React.useMemo(
    () =>
      resolveFieldConfigBoundNames(renderConfig).map((name) =>
        namePrefix ? `${namePrefix}.${name}` : name,
      ),
    [namePrefix, renderConfig],
  )
}

function useRegisteredFieldFrame<TControl>(
  registration: FieldRegistration<TControl>,
  resolved: ResolvedFieldRender,
  field: ControllerRenderProps<FieldValues, FieldPath<FieldValues>>,
  fieldErrorMessage?: unknown,
  presentedValidation?: FieldErrorPresentation,
) {
  const renderConfig = resolved.config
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
  const commands = useValueCommands(field, binding, {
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
  const computedValidation = useFieldErrorPresentation(fieldErrorMessage, resolved.fullName)
  const validation = presentedValidation ?? computedValidation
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
    field,
    presentationSize: resolved.presentationSize,
    controlSize: resolved.controlSize,
    namePrefix: resolved.namePrefix,
    hintIcon: resolved.hintIcon,
    resolvedSuggestions: resolved.resolvedSuggestions,
    config: renderConfig,
  }

  return { frame, chrome, control }
}

function CollapsedOptionalDisclosureRegisteredField<TControl>({
  registration,
  resolved,
  binding,
}: {
  registration: FieldRegistration<TControl>
  resolved: ResolvedFieldRender
  binding: ReturnType<FieldRegistration<TControl>['value']>
}) {
  const { setValue, unregister } = useFormContext()
  const fullName = resolved.fullName as FieldPath<FieldValues>
  const field = React.useMemo(
    () =>
      ({
        name: fullName,
        value: undefined,
        onChange: (next: unknown) => {
          if (next === binding.clearValue) {
            unregister(fullName, { keepValue: false })
            setValue(fullName, undefined as never, {
              shouldDirty: true,
              shouldValidate: false,
            })
            return
          }
          setValue(fullName, next as never, { shouldDirty: true, shouldValidate: true })
        },
        onBlur: () => undefined,
        ref: () => undefined,
      }) as ControllerRenderProps<FieldValues, FieldPath<FieldValues>>,
    [binding.clearValue, fullName, setValue, unregister],
  )
  const { frame, chrome, control } = useRegisteredFieldFrame(
    registration,
    resolved,
    field,
    undefined,
  )
  const Render = registration.render as React.ComponentType<
    { control: TControl } & RegisteredFieldChrome
  >

  return (
    <FieldPresenceProvider value={frame}>
      <Render control={control} {...chrome} />
    </FieldPresenceProvider>
  )
}

function ActiveRegisteredField<TControl>({
  registration,
  resolved,
}: {
  registration: FieldRegistration<TControl>
  resolved: ResolvedFieldRender
}) {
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
  const boundPaths = useRegisteredFieldBoundPaths(renderConfig, resolved.namePrefix)
  const progressiveField = useProgressiveFieldBinding({
    field,
    renderConfig,
    fullName: resolved.fullName,
    namePrefix: resolved.namePrefix,
    boundPaths,
    commitPhase: registration.commitPhase,
  })
  const presentedValidation = useFieldErrorPresentation(fieldState.error, resolved.fullName)
  const { frame, chrome, control } = useRegisteredFieldFrame(
    registration,
    resolved,
    progressiveField,
    undefined,
    presentedValidation,
  )
  const Render = registration.render as React.ComponentType<
    { control: TControl } & RegisteredFieldChrome
  >

  return (
    <FieldPresenceProvider value={frame}>
      <Render control={control} {...chrome} />
    </FieldPresenceProvider>
  )
}

/**
 * Binder body shared by `StandardFieldRenderer` and the extension proof.
 * Optional-disclosure leaves stay unregistered while collapsed so inactive
 * values do not materialize on parent objects. Populated leaves bind normally.
 */
export function RegisteredField<TControl>({
  registration,
  resolved,
}: {
  registration: FieldRegistration<TControl>
  resolved: ResolvedFieldRender
}): React.ReactElement {
  const renderConfig = resolved.config
  assertOptionalDisclosureFieldConfig(resolved.authored)
  const binding = registration.value(renderConfig)
  const disclosureEnabled = registration.disclosureEnabled?.(renderConfig) ?? true
  const disclosure = readOptionalDisclosure(renderConfig, disclosureEnabled)
  const watchedValue = useWatch({ name: resolved.fullName })
  const collapsed =
    disclosure &&
    numberDisclosureEnabled(renderConfig) &&
    !optionalDisclosurePopulated(disclosure, binding, watchedValue)

  if (collapsed) {
    return (
      <CollapsedOptionalDisclosureRegisteredField
        registration={registration}
        resolved={resolved}
        binding={binding}
      />
    )
  }

  return <ActiveRegisteredField registration={registration} resolved={resolved} />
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
