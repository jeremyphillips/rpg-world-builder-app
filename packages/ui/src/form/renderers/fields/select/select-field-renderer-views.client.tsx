'use client'

import type { RefObject } from 'react'
import type { ControllerRenderProps } from 'react-hook-form'

import { Button } from '../../../../components/button/button.client'
import { FieldReadOnlyValueField } from '../../../../components/field/anatomy/field-read-only-value.client'
import { SelectField } from '../../../../components/field/select-field/select-field'
import type { FieldCopyContext } from '../../../config/field-copy-context.lib'
import type { SelectFieldOptionListItem } from '../../../field-config'
import type { FieldValidationProps } from '../../../../components/field/anatomy/field-validation-props'
import { formMicroActionButtonProps } from '../../../form-micro-action'
import type { SelectControlProjection } from '../../presence/standard-control-projections'
import type { SelectFieldChromeProps } from './select-field-renderer.lib'
import type { FieldLayoutRecommendation } from '../../../../components/field/anatomy/field-recommendation.types'

type SelectChrome = SelectFieldChromeProps

type SelectFieldReadOnlyViewProps = {
  chrome: SelectChrome
  displayValue: string
  validation: FieldValidationProps
}

export function SelectFieldReadOnlyView({
  chrome,
  displayValue,
  validation,
}: SelectFieldReadOnlyViewProps) {
  return <FieldReadOnlyValueField displayValue={displayValue} {...chrome} {...validation} />
}

type SelectFieldCommittedViewProps = {
  changeButtonRef: RefObject<HTMLButtonElement | null>
  changeLabel: string
  chrome: SelectChrome
  committedLabel: string | null
  displayValue: string
  disabled: boolean | undefined
  fieldLabel: string
  onBeginChange: () => void
  validation: FieldValidationProps
}

export function SelectFieldCommittedView({
  changeButtonRef,
  changeLabel,
  chrome,
  committedLabel,
  displayValue,
  disabled,
  fieldLabel,
  onBeginChange,
  validation,
}: SelectFieldCommittedViewProps) {
  return (
    <FieldReadOnlyValueField
      displayValue={committedLabel ?? displayValue}
      className="px-0"
      controlEnd={
        <Button
          {...formMicroActionButtonProps}
          variant="primary"
          ref={changeButtonRef}
          className="shrink-0"
          disabled={disabled}
          aria-label={`${changeLabel} ${fieldLabel}`}
          onClick={onBeginChange}
        >
          {changeLabel}
        </Button>
      }
      {...chrome}
      {...validation}
    />
  )
}

type SelectFieldEditorViewProps = {
  chrome: SelectChrome
  control: SelectControlProjection
  copyContext: FieldCopyContext
  field: ControllerRenderProps
  onBlur: () => void
  onOpenChange: (open: boolean) => void
  onValueChange: (next: string) => void
  onClear: () => void
  resolvedOptions: readonly SelectFieldOptionListItem[]
  recommendation?: FieldLayoutRecommendation | null
  validation: FieldValidationProps
  value: string
}

export function SelectFieldEditorView({
  chrome,
  control,
  copyContext,
  field,
  onBlur,
  onOpenChange,
  onValueChange,
  onClear,
  resolvedOptions,
  recommendation,
  validation,
  value,
}: SelectFieldEditorViewProps) {
  return (
    <SelectField
      options={[...resolvedOptions]}
      placeholder={control.placeholder}
      noun={copyContext.noun ?? control.noun}
      digits={control.digits}
      sizingLabel={control.sizingLabel}
      sizingLabels={control.sizingLabels}
      name={field.name}
      disabled={control.disabled}
      value={value}
      onValueChange={onValueChange}
      onBlur={onBlur}
      onOpenChange={onOpenChange}
      clearable={control.clearable}
      clearAccessibleName={control.clearAccessibleName}
      {...chrome}
      {...validation}
      onClear={onClear}
      recommendation={recommendation}
    />
  )
}
