'use client'

import * as React from 'react'
import { useFormContext } from 'react-hook-form'

import {
  applyFieldAssignOnValueChange,
  resolveAssignOnValueChangeSiblingPath,
} from '../../../config/field-assign-on-value-change.lib'
import type { SelectFieldConfig } from '../../../field-config'
import { resolveFieldCopyContext } from '../../../config/field-copy-context.lib'
import { assertOptionalDisclosureFieldConfig } from '../../../config/optional-disclosure-config.lib'
import { buildFieldShellProps } from '../../field-shell-props.lib'
import type { ResolvedFieldRender } from '../../field-resolved-render.types'
import { useDependsOnValues } from '../../../config/form-depends-on.client'
import { optionalDisclosureDependsOnPaths } from '../../../config/optional-disclosure-config.lib'
import { FieldPresenceProvider } from '../../presence/field-presence-context.client'
import { resolveLeafPresenceFrame } from '../../presence/resolve-leaf-presence-frame'
import {
  projectSelectControl,
  selectRegistrationValue,
} from '../../presence/standard-control-projections'
import { useValueCommands } from '../../presence/use-value-commands.client'
import type { SelectFieldChromeProps } from './select-field-renderer.lib'
import {
  SelectFieldCommittedView,
  SelectFieldEditorView,
  SelectFieldReadOnlyView,
} from './select-field-renderer-views.client'
import { useSelectFieldChangePresentation } from './use-select-field-change-presentation.client'
import {
  useSelectFieldRendererState,
  type SelectFieldResolvedStateInput,
} from './use-select-field-renderer-state.client'

export interface SelectFieldRendererProps {
  resolved: ResolvedFieldRender
}

function selectStateInput(resolved: ResolvedFieldRender): SelectFieldResolvedStateInput {
  return {
    config: resolved.config as SelectFieldConfig,
    presentationSize: resolved.presentationSize,
    controlSize: resolved.controlSize,
    hint: resolved.hint,
    hintPosition: resolved.hintPosition,
    fullName: resolved.fullName,
    namePrefix: resolved.namePrefix,
  }
}

function selectChrome(
  resolved: ResolvedFieldRender,
  state: ReturnType<typeof useSelectFieldRendererState>,
): SelectFieldChromeProps {
  const shell = buildFieldShellProps(
    {
      config: state.renderConfig,
      id: resolved.id,
      hint: state.hint,
      hintPosition: state.hintPosition,
      presentationSize: state.presentationSize,
      controlSize: state.controlSize,
    },
    state.validation,
    { sizes: 'both', label: 'visible' },
  )
  return {
    ...shell,
    digits: state.renderConfig.digits,
    sizingLabel: state.renderConfig.sizingLabel,
    sizingLabels: state.renderConfig.sizingLabels,
    labelPosition: state.renderConfig.labelPosition,
  }
}

/** RHF adapter for `SelectField` with array filtering, read-only presentation, and disclosure. */
export function SelectFieldRenderer({ resolved }: SelectFieldRendererProps) {
  const config = resolved.config as SelectFieldConfig
  assertOptionalDisclosureFieldConfig(config)
  return <BoundSelectField resolved={resolved} config={config} />
}

function BoundSelectField({
  resolved,
  config,
}: SelectFieldRendererProps & { config: SelectFieldConfig }) {
  const { getValues, setValue, unregister } = useFormContext()
  const state = useSelectFieldRendererState(selectStateInput(resolved))
  const copyContext = resolveFieldCopyContext(state.renderConfig)
  const chrome = selectChrome(resolved, state)
  const changeLabel = state.renderConfig.presentation?.change?.label
  const changePresentation = useSelectFieldChangePresentation({
    changeLabel,
    field: state.field,
    fieldId: resolved.id,
    flatOptions: state.flatOptions,
    onFieldBlur: state.field.onBlur,
  })
  const handleValueChange = React.useCallback(
    (next: string) => {
      const assign = state.renderConfig.assignOnValueChange
      const siblingPath = assign
        ? resolveAssignOnValueChangeSiblingPath(resolved.namePrefix, assign.siblingName)
        : undefined
      const siblingBeforeChange = siblingPath ? getValues(siblingPath) : undefined
      changePresentation.handleValueChange(next)
      applyFieldAssignOnValueChange(assign, {
        namePrefix: resolved.namePrefix,
        getValues,
        setValue,
        unregister,
        nextValue: next,
        siblingBeforeChange,
      })
    },
    [
      changePresentation,
      getValues,
      resolved.namePrefix,
      setValue,
      state.renderConfig.assignOnValueChange,
      unregister,
    ],
  )

  const projected = projectSelectControl(config)
  const binding = selectRegistrationValue(config)
  const disclosure = config.optionalDisclosure
  const dependencyValues = useDependsOnValues(
    disclosure ? optionalDisclosureDependsOnPaths(disclosure) : [],
    resolved.namePrefix,
  )
  const gateValues = useDependsOnValues(disclosure?.addGate?.dependsOn ?? [], resolved.namePrefix)
  const commands = useValueCommands(
    {
      value: state.field.value,
      onChange: (value) => {
        state.field.onChange(value)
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
  })

  if (state.isReadOnly) {
    return (
      <SelectFieldReadOnlyView
        chrome={chrome}
        displayValue={state.displayValue}
        validation={state.validation}
      />
    )
  }

  if (changeLabel && !changePresentation.showEditor) {
    return (
      <SelectFieldCommittedView
        changeButtonRef={changePresentation.changeButtonRef}
        changeLabel={changeLabel}
        chrome={chrome}
        committedLabel={changePresentation.committedLabel ?? null}
        displayValue={state.displayValue}
        disabled={state.renderConfig.disabled}
        fieldLabel={state.renderConfig.label}
        onBeginChange={changePresentation.beginChange}
        validation={state.validation}
      />
    )
  }

  return (
    <FieldPresenceProvider value={frame}>
      <SelectFieldEditorView
        chrome={chrome}
        copyContext={copyContext}
        field={state.field}
        onBlur={changePresentation.exitChangeOnBlur}
        onOpenChange={changePresentation.handleOpenChange}
        onValueChange={handleValueChange}
        renderConfig={state.renderConfig}
        resolvedOptions={state.resolvedOptions}
        validation={state.validation}
        value={changePresentation.value}
      />
    </FieldPresenceProvider>
  )
}
