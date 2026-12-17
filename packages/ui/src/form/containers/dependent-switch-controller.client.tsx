'use client'

import { useController } from 'react-hook-form'

import { SwitchField } from '../../components/field/switch-field/switch-field'
import { pickFieldChromeProps } from '../../components/field/anatomy/field-chrome.variants'
import { useFieldErrorPresentation } from '../context/array-item-presentation.context'
import { useSchemaFieldSizing } from '../context/form-section.context'
import {
  resolveFieldHintPresentation,
  type DependentConfig,
  type SwitchFieldConfig,
} from '../field-config'
import { collectDependentClearingFields } from '../config/confirm-before-clear.lib'
import { useConfirmBeforeClear } from '../config/use-confirm-before-clear.client'
import { useLateBaselineRegistration } from '../session/form-session-baseline.client'
import { useProgressiveFieldBinding } from '../session/use-progressive-field-binding.client'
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
  const progressiveField = useProgressiveFieldBinding({
    field,
    renderConfig: controller,
    fullName,
    namePrefix,
    boundPaths: [fullName],
    commitPhase: 'change',
  })
  const validation = useFieldErrorPresentation(fieldState.error?.message, fullName)
  const clearingFields = collectDependentClearingFields(item.dependents.fields)

  const { attemptClear, confirmDialog } = useConfirmBeforeClear({
    confirmBeforeClear: item.confirmBeforeClear,
    clearingFields,
    namePrefix,
    onClear: () => field.onChange(false),
  })

  const handleCheckedChange = (checked: boolean) => {
    if (checked) {
      progressiveField.onChange(true)
      return
    }

    if (item.confirmBeforeClear) {
      attemptClear()
      return
    }

    progressiveField.onChange(false)
  }

  return (
    <>
      <SwitchField
        id={id}
        {...pickFieldChromeProps(controller)}
        label={controller.label}
        labelVisibility={controller.labelVisibility}
        labelPosition={controller.labelPosition}
        error={validation.error}
        invalid={validation.invalid}
        describedBy={validation.describedBy}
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
        onBlur={progressiveField.onBlur}
      />
      {confirmDialog}
    </>
  )
}
