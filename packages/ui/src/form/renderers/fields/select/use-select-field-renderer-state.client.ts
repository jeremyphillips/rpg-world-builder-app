'use client'

import { useEffect, useMemo } from 'react'

import {
  applyArrayFilterSelectOptions,
  useArrayFieldContext,
} from '../../../context/array-field.context'
import type { SelectFieldConfig } from '../../../field-config'
import {
  filterSelectFieldOptionList,
  flattenSelectFieldOptions,
  isSelectFieldReadOnly,
  resolveSelectFieldDisplayLabel,
} from '../../../field-config'
import {
  coerceStoredChoiceValue,
  storedChoiceValuesEqual,
} from '../../../config/choice-field-value.lib'
import type { ControllerRenderProps } from 'react-hook-form'
import { selectFieldEmptySentinel, soleSelectOptionValue } from './select-field-renderer.lib'

/** Parent-resolved select config. Array filtering and read-only commit stay in this hook. */
export type SelectFieldResolvedStateInput = {
  config: SelectFieldConfig
  field: ControllerRenderProps
}

export function useSelectFieldRendererState({ config, field }: SelectFieldResolvedStateInput) {
  const arrayContext = useArrayFieldContext()
  const renderConfig = config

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

  const emptySentinel = selectFieldEmptySentinel(renderConfig)

  useEffect(() => {
    const coerced = coerceStoredChoiceValue(false, field.value, emptySentinel)
    if (!storedChoiceValuesEqual(false, field.value, coerced)) {
      field.onChange(coerced)
    }
  }, [emptySentinel, field])

  const displayValue =
    resolveSelectFieldDisplayLabel(field.value, flatOptions) ?? String(field.value ?? '')

  return {
    renderConfig,
    field,
    resolvedOptions,
    flatOptions,
    isReadOnly,
    displayValue,
  }
}
