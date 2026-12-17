'use client'

import { useController, useFormState } from 'react-hook-form'

import { SwitchField } from '../../components/field/switch-field/switch-field'
import { pickFieldChromeProps } from '../../components/field/anatomy/field-chrome.variants'
import { useSchemaFieldSizing } from '../context/form-section.context'
import { resolveNestedFieldErrorMessage } from '../errors/resolve-field-error-message'
import {
  resolveFieldHintPresentation,
  type DependentConfig,
  type SwitchFieldConfig,
} from '../field-config'
import { collectDependentClearingFields } from '../config/confirm-before-clear.lib'
import { useConfirmBeforeClear } from '../config/use-confirm-before-clear.client'
import { useLateBaselineRegistration } from '../session/form-session-baseline.client'
import { buildFieldControlId } from './form-conditional.client'

interface DependentSwitchControllerProps {
  item: DependentConfig
  controller: SwitchFieldConfig
  idPrefix: string
  namePrefix?: string
}

/** Switch controller for dependent sections with optional confirm-before-clear. */
export function DependentSwitchController({
  item,
  controller,
  idPrefix,
  namePrefix,
}: DependentSwitchControllerProps) {
  const fullName = namePrefix ? `${namePrefix}.${controller.name}` : controller.name
  const switchDefault = controller.defaultValue ?? false
  useLateBaselineRegistration(fullName, switchDefault)
  const id = buildFieldControlId(idPrefix, namePrefix, controller.name)
  const { presentationSize, controlSize } = useSchemaFieldSizing(controller.controlSizeOverride)
  const hintPresentation = resolveFieldHintPresentation(controller, {})
  const { field, fieldState } = useController({
    name: fullName,
    defaultValue: switchDefault,
  })
  const { errors } = useFormState()
  const errorMessage = fieldState.error?.message ?? resolveNestedFieldErrorMessage(errors, fullName)
  const clearingFields = collectDependentClearingFields(item.dependents.fields)

  const { attemptClear, confirmDialog } = useConfirmBeforeClear({
    confirmBeforeClear: item.confirmBeforeClear,
    clearingFields,
    namePrefix,
    onClear: () => field.onChange(false),
  })

  const handleCheckedChange = (checked: boolean) => {
    if (checked) {
      field.onChange(true)
      return
    }

    if (item.confirmBeforeClear) {
      attemptClear()
      return
    }

    field.onChange(false)
  }

  return (
    <>
      <SwitchField
        id={id}
        {...pickFieldChromeProps(controller)}
        label={controller.label}
        labelVisibility={controller.labelVisibility}
        labelPosition={controller.labelPosition}
        error={errorMessage}
        invalid={Boolean(errorMessage)}
        hint={hintPresentation.text}
        hintPosition={hintPresentation.position}
        info={controller.info}
        required={controller.required}
        width={controller.width}
        size={presentationSize}
        controlSize={controlSize}
        disabled={controller.disabled}
        checked={field.value ?? false}
        onCheckedChange={handleCheckedChange}
        onBlur={field.onBlur}
      />
      {confirmDialog}
    </>
  )
}
