'use client'

import * as React from 'react'
import { useController, useFormContext, useFormState } from 'react-hook-form'

import {
  applyFieldAssignOnValueChange,
  resolveAssignOnValueChangeSiblingPath,
} from '../config/field-assign-on-value-change.lib'
import { assertOptionalDisclosureFieldConfig } from '../config/optional-disclosure-config.lib'
import { useFieldErrorPresentation } from '../context/array-item-presentation.context'
import { useFormUiContext } from '../context/form-ui.context'
import { isPathRevealed } from '../errors/resolve-field-error-presentation.lib'
import { useFileFieldRemotePreview } from '../context/file-field-props.context'
import {
  fieldDefaultValue,
  resolveFieldConfigBoundNames,
  resolveFieldConfigPrimaryName,
  type FieldType,
} from '../field-config'
import { resolveFieldLabelVisibility } from '../form-heading.lib'
import {
  fieldRenderers,
  isFieldRegistration,
  type RenderArgs,
} from './field-renderer-adapters.client'
import type { StandardRegistryFieldConfig } from './field-renderer-families.lib'
import type { ResolvedFieldRender } from './field-resolved-render.types'
import type { FieldRegistration } from './presence/field-presence.types'
import { useLateBaselineRegistration } from '../session/form-session-baseline.client'
import { renderRegisteredField } from './render-registered-field.client'

/**
 * Single-controller binding and progressive validation. Registered kinds share
 * `renderRegisteredField`. Other standard kinds keep this binder.
 */
export function StandardFieldRenderer({ resolved }: { resolved: ResolvedFieldRender }) {
  const renderConfig = resolved.config as StandardRegistryFieldConfig
  const entry = fieldRenderers[renderConfig.type]
  if (isFieldRegistration(entry)) {
    return <RegisteredStandardField registration={entry} resolved={resolved} />
  }
  return (
    <FunctionStandardField
      resolved={resolved}
      render={entry as (args: RenderArgs<FieldType>) => React.ReactElement}
    />
  )
}

function RegisteredStandardField({
  registration,
  resolved,
}: {
  registration: FieldRegistration<any>
  resolved: ResolvedFieldRender
}) {
  return renderRegisteredField(registration, resolved)
}

function FunctionStandardField({
  resolved,
  render,
}: {
  resolved: ResolvedFieldRender
  render: (args: RenderArgs<FieldType>) => React.ReactElement
}) {
  const renderConfig = resolved.config as StandardRegistryFieldConfig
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
  const remotePreview = useFileFieldRemotePreview(resolveFieldConfigPrimaryName(resolved.authored))
  const validation = useFieldErrorPresentation(undefined, resolved.fullName)
  assertOptionalDisclosureFieldConfig(resolved.authored)
  const labelVisibility = resolveFieldLabelVisibility(renderConfig)

  return render({
    config: renderConfig,
    presentationSize: resolved.presentationSize,
    controlSize: resolved.controlSize,
    field: progressiveField,
    id: resolved.id,
    hint: resolved.hint,
    hintPosition: resolved.hintPosition,
    hintIcon: resolved.hintIcon,
    labelVisibility,
    ...validation,
    remotePreview,
    namePrefix: resolved.namePrefix,
  })
}
