'use client'

import { useEffect, useMemo } from 'react'
import { useController, useFormContext } from 'react-hook-form'

import {
  applyArrayFilterSelectOptions,
  useArrayFieldContext,
} from '../../../context/array-field.context'
import { useFieldErrorPresentation } from '../../../context/array-item-presentation.context'
import type { FieldSize } from '../../../../components/ui/field.client'
import type { FieldHintPosition } from '../../../../components/ui/field.variants'
import type { SelectFieldConfig } from '../../../field-config'
import {
  fieldDefaultValue,
  filterSelectFieldOptionList,
  flattenSelectFieldOptions,
  isSelectFieldReadOnly,
  resolveSelectFieldDisplayLabel,
} from '../../../field-config'
import {
  coerceStoredChoiceValue,
  storedChoiceValuesEqual,
} from '../../../config/choice-field-value.lib'
import { soleSelectOptionValue } from './select-field-renderer.lib'

/** Parent-resolved select config. Array filtering and read-only commit stay in this hook. */
export type SelectFieldResolvedStateInput = {
  config: SelectFieldConfig
  presentationSize: FieldSize
  controlSize: FieldSize
  hint?: string
  hintPosition?: FieldHintPosition
  fullName: string
  namePrefix?: string
}

export function useSelectFieldRendererState({
  config,
  presentationSize,
  controlSize,
  hint,
  hintPosition,
  fullName,
}: SelectFieldResolvedStateInput) {
  const arrayContext = useArrayFieldContext()
  const renderConfig = config
  const { getValues } = useFormContext()

  const authoredDefault = fieldDefaultValue(config)
  const retainedValue = config.shouldUnregister === false ? getValues(fullName) : undefined
  const { field } = useController({
    name: fullName,
    defaultValue: retainedValue !== undefined ? retainedValue : authoredDefault,
    ...(config.shouldUnregister === undefined ? {} : { shouldUnregister: config.shouldUnregister }),
  })
  const validation = useFieldErrorPresentation(undefined, fullName)

  const resolvedOptions = useMemo(
    () =>
      filterSelectFieldOptionList(renderConfig.options ?? [], (options) =>
        applyArrayFilterSelectOptions(options, renderConfig.name, arrayContext),
      ),
    [arrayContext, renderConfig.name, renderConfig.options],
  )
  const flatOptions = useMemo(() => flattenSelectFieldOptions(resolvedOptions), [resolvedOptions])

  const isReadOnly = isSelectFieldReadOnly(renderConfig, flatOptions)
  const readOnlyValue = soleSelectOptionValue(flatOptions)

  useEffect(() => {
    if (!isReadOnly || readOnlyValue == null || field.value === readOnlyValue) return
    field.onChange(readOnlyValue)
  }, [field, isReadOnly, readOnlyValue])

  useEffect(() => {
    const coerced = coerceStoredChoiceValue(false, field.value, '')
    if (!storedChoiceValuesEqual(false, field.value, coerced)) {
      field.onChange(coerced)
    }
  }, [field])

  const displayValue =
    resolveSelectFieldDisplayLabel(field.value, flatOptions) ?? String(field.value ?? '')

  return {
    renderConfig,
    presentationSize,
    controlSize,
    hint,
    hintPosition,
    field,
    validation,
    resolvedOptions,
    flatOptions,
    isReadOnly,
    displayValue,
  }
}
