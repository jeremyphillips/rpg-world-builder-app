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
import { SelectControlAdapter } from '../../control-adapters/select-control-adapter.client'
import { LeafOptionalDisclosureField } from '../../presence/leaf-optional-disclosure-field.client'
import { useSelectLeafOptionalDisclosureBinding } from '../../presence/select-field-presence-write-port.client'
import { resolveOptionalDisclosureOpenControlFeedback } from '../../optional-disclosure/optional-disclosure-open-control-feedback.lib'
import type { SelectFieldChromeProps } from './select-field-renderer.lib'
import { normalizedSelectFieldValue } from './select-field-renderer.lib'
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

  const leafOptionalDisclosure = useSelectLeafOptionalDisclosureBinding(
    resolved.fullName,
    resolved.namePrefix,
    config,
    state.field,
  )

  if (state.isReadOnly) {
    return (
      <SelectFieldReadOnlyView
        chrome={chrome}
        displayValue={state.displayValue}
        validation={state.validation}
      />
    )
  }

  if (leafOptionalDisclosure) {
    return (
      <LeafOptionalDisclosureField
        config={config}
        binding={leafOptionalDisclosure}
        {...chrome}
        renderControl={({ presence }) => {
          const feedback = resolveOptionalDisclosureOpenControlFeedback({
            open: presence.open,
            controlId: resolved.id,
            error: state.validation.error,
            invalid: state.validation.invalid,
            hint: state.hint,
            hintPosition: state.hintPosition,
            describedBy: state.validation.describedBy,
          })
          return (
            <SelectControlAdapter
              id={resolved.id}
              label={state.renderConfig.label}
              controlSize={state.controlSize}
              options={state.resolvedOptions}
              name={state.field.name}
              disabled={state.renderConfig.disabled}
              value={normalizedSelectFieldValue(state.field.value)}
              placeholder={state.renderConfig.placeholder}
              noun={copyContext.noun}
              digits={state.renderConfig.digits}
              sizingLabel={state.renderConfig.sizingLabel}
              sizingLabels={state.renderConfig.sizingLabels}
              labelPosition={state.renderConfig.labelPosition}
              clearable={state.renderConfig.clearable}
              clearAccessibleName={state.renderConfig.clearAccessibleName}
              onClear={() => state.field.onChange('')}
              onValueChange={handleValueChange}
              onBlur={state.field.onBlur}
              invalid={feedback.controlInvalid}
              describedBy={feedback.controlDescribedBy}
              participatesInFieldRoot={false}
            />
          )
        }}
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
  )
}
