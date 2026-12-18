'use client'

import { useController, useWatch } from 'react-hook-form'

import { InputSelectField } from '../../../components/field/input-select-field/input-select-field.client'
import { buildFieldShellProps } from '../field-shell-props.lib'
import type { FieldHintPosition } from '../../../components/field/anatomy/field.variants'
import { resolveValueDigitsFromConfig } from '../../config/input-field-value-digits.lib'
import { fieldDefaultValue, type InputSelectFieldConfig } from '../../field-config'
import { useFieldErrorPresentation } from '../../context/array-item-presentation.context'
import { useSchemaFieldSizing } from '../../context/form-section.context'
import { useLateBaselineRegistration } from '../../session/form-session-baseline.client'

function asRecord(value: unknown): Record<string, unknown> {
  return value != null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {}
}

export interface InputSelectFieldRendererProps {
  config: InputSelectFieldConfig
  /** Full RHF path to the composite object (e.g. `cost`, `duration`, `castingTime.normal`). */
  fullName: string
  id: string
  /** Prefix for `valueDigitsDependsOn` paths inside array items (e.g. `traits.0`). */
  namePrefix?: string
  hint?: string
  hintPosition?: FieldHintPosition
}

/**
 * RHF adapter for `InputSelectField`: binds `valueKey` / `unitKey` as separate
 * nested paths (e.g. `duration.value`, `duration.unit`) so sibling dot-path
 * fields (`duration.kind`, …) can coexist and conditional remount restores
 * per-key defaults via `useController({ defaultValue })`.
 */
function resolvePrefixedDependsOn(
  namePrefix: string | undefined,
  dependsOn: string | undefined,
): string | undefined {
  if (!dependsOn) return undefined
  return namePrefix ? `${namePrefix}.${dependsOn}` : dependsOn
}

function coerceInputSelectValue(
  inputType: InputSelectFieldConfig['inputType'],
  rawValue: unknown,
): number | string | undefined {
  if (inputType === 'number') {
    return typeof rawValue === 'number' ? rawValue : undefined
  }
  return rawValue != null ? String(rawValue) : undefined
}

export function InputSelectFieldRenderer({
  config,
  fullName,
  id,
  namePrefix,
  hint,
  hintPosition,
}: InputSelectFieldRendererProps) {
  const { presentationSize, controlSize } = useSchemaFieldSizing(config.controlSizeOverride)
  const valueKey = config.valueKey ?? 'value'
  const unitKey = config.unitKey ?? 'unit'
  const valuePath = `${fullName}.${valueKey}`
  const unitPath = `${fullName}.${unitKey}`
  const configDefault = asRecord(fieldDefaultValue(config))
  const valueDefault = configDefault[valueKey]
  const unitDefault = config.unitValue ?? configDefault[unitKey]
  const isFixedUnit = Boolean(config.fixedUnit)
  useLateBaselineRegistration(valuePath, valueDefault)
  useLateBaselineRegistration(unitPath, unitDefault)

  const { field: valueField, fieldState: valueFieldState } = useController({
    name: valuePath,
    defaultValue: valueDefault,
  })
  const { field: unitField, fieldState: unitFieldState } = useController({
    name: unitPath,
    defaultValue: unitDefault,
  })
  const valuePresentation = useFieldErrorPresentation(valueFieldState.error?.message, valuePath)
  const unitPresentation = useFieldErrorPresentation(unitFieldState.error?.message, unitPath)
  const validation = {
    error: valuePresentation.error ?? unitPresentation.error,
    invalid: valuePresentation.invalid || unitPresentation.invalid ? true : undefined,
    describedBy: valuePresentation.describedBy ?? unitPresentation.describedBy,
  }

  const prefixedDependsOn = resolvePrefixedDependsOn(namePrefix, config.valueDigitsDependsOn)
  const watchedKind = useWatch({ name: prefixedDependsOn ?? '', disabled: !prefixedDependsOn })
  const valueDigits = resolveValueDigitsFromConfig(config, watchedKind)
  const value = coerceInputSelectValue(config.inputType, valueField.value)
  const unit = unitField.value != null ? String(unitField.value) : ''
  function handleBlur() {
    valueField.onBlur()
    unitField.onBlur()
  }

  return (
    <InputSelectField
      {...buildFieldShellProps(
        {
          config,
          id,
          hint,
          hintPosition,
          presentationSize,
          controlSize,
        },
        validation,
        { sizes: 'none', label: 'visible' },
      )}
      inputType={config.inputType}
      options={config.options ?? []}
      searchable={config.searchable}
      unitPlaceholder={config.unitPlaceholder}
      unitDisabled={config.unitDisabled}
      unitMode={isFixedUnit ? 'label' : 'select'}
      fixedUnit={config.fixedUnit}
      size={presentationSize}
      controlSize={controlSize}
      min={config.min}
      max={config.max}
      step={config.step}
      placeholder={config.placeholder}
      valueDigits={valueDigits}
      formatGrouped={config.formatGrouped}
      value={value}
      unit={unit}
      onValueChange={valueField.onChange}
      onUnitChange={isFixedUnit ? () => undefined : unitField.onChange}
      onBlur={handleBlur}
    />
  )
}
