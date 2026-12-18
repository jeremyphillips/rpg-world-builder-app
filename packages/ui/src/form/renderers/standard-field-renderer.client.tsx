'use client'

import * as React from 'react'
import { useController, useFormContext } from 'react-hook-form'

import { assertOptionalDisclosureFieldConfig } from '../config/optional-disclosure-config.lib'
import { useFieldErrorPresentation } from '../context/array-item-presentation.context'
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
import { useProgressiveFieldBinding } from '../session/use-progressive-field-binding.client'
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
  })
  const remotePreview = useFileFieldRemotePreview(resolveFieldConfigPrimaryName(resolved.authored))
  const validation = useFieldErrorPresentation(fieldState.error?.message, resolved.fullName)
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
