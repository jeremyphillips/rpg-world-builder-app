'use client'

import type { ReactElement } from 'react'
import { useFormContext } from 'react-hook-form'

import { resolveFieldCopyContext } from '../../../config/field-copy-context.lib'
import type { SelectFieldConfig } from '../../../field-config'
import type { SelectControlProjection } from '../../presence/standard-control-projections'
import type { RegisteredFieldChrome } from '../../presence/field-presence.types'
import { type SelectFieldChromeProps, selectFieldEmptySentinel } from './select-field-renderer.lib'
import {
  SelectFieldCommittedView,
  SelectFieldEditorView,
  SelectFieldReadOnlyView,
} from './select-field-renderer-views.client'
import { useSelectFieldChangePresentation } from './use-select-field-change-presentation.client'
import { useSelectFieldRendererState } from './use-select-field-renderer-state.client'
import { useChoiceFieldRecommendation } from '../use-choice-field-recommendation.client'

function selectChrome(
  control: SelectControlProjection,
  shell: RegisteredFieldChrome['shell'],
): SelectFieldChromeProps {
  return {
    ...shell,
    digits: control.digits,
    sizingLabel: control.sizingLabel,
    sizingLabels: control.sizingLabels,
  }
}

export function SelectFieldRegistryRenderer({
  control,
  shell,
  field,
  id,
  config,
}: { control: SelectControlProjection } & RegisteredFieldChrome): ReactElement {
  const renderConfig = config as SelectFieldConfig
  const form = useFormContext()
  const state = useSelectFieldRendererState({ config: renderConfig, field })
  const { recommendation, selectOptions } = useChoiceFieldRecommendation(renderConfig, {
    options: state.flatOptions,
    selectOptionList: state.resolvedOptions,
    value: field.value as string | undefined,
    disabled: control.disabled,
  })
  const clearedValue = selectFieldEmptySentinel(renderConfig)
  const copyContext = resolveFieldCopyContext(renderConfig)
  const chrome = selectChrome(control, shell)
  const validation = {
    error: shell.error,
    invalid: shell.invalid,
    describedBy: shell.describedBy,
  }
  const changeLabel = renderConfig.presentation?.change?.label
  const changePresentation = useSelectFieldChangePresentation({
    changeLabel,
    field,
    fieldId: id,
    flatOptions: state.flatOptions,
    onFieldBlur: field.onBlur,
    emptySentinel: clearedValue,
  })

  if (state.isReadOnly) {
    return (
      <SelectFieldReadOnlyView
        chrome={chrome}
        displayValue={state.displayValue}
        validation={validation}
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
        disabled={control.disabled}
        fieldLabel={control.label}
        onBeginChange={changePresentation.beginChange}
        validation={validation}
      />
    )
  }

  return (
    <SelectFieldEditorView
      chrome={chrome}
      control={control}
      copyContext={copyContext}
      field={field}
      onBlur={changePresentation.exitChangeOnBlur}
      onOpenChange={changePresentation.handleOpenChange}
      onValueChange={changePresentation.handleValueChange}
      onClear={() => {
        form.resetField(field.name, {
          defaultValue: clearedValue as never,
          keepDirty: true,
        })
        form.setValue(field.name, clearedValue as never, { shouldDirty: true, shouldTouch: true })
      }}
      resolvedOptions={selectOptions ?? state.resolvedOptions}
      recommendation={recommendation}
      validation={validation}
      value={changePresentation.value}
    />
  )
}
