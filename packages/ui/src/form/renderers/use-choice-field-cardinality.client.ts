'use client'

import { useCallback, useEffect, useMemo } from 'react'
import type { ControllerRenderProps, FieldValues } from 'react-hook-form'

import {
  coerceStoredChoiceValue,
  persistChoiceFieldValue,
  storedChoiceValuesEqual,
} from '../config/choice-field-value.lib'

/** Keeps combobox and chips controls writing scalar or string[] values matching `multiple`. */
export function useChoiceFieldCardinalityBinding(
  multiple: boolean | undefined,
  field: ControllerRenderProps<FieldValues, string>,
  emptyValue: string | string[],
): {
  value: string | string[] | undefined
  onChange: (next: string | string[] | undefined) => void
  onBlur: ControllerRenderProps<FieldValues, string>['onBlur']
} {
  const value = useMemo(
    () => coerceStoredChoiceValue(multiple, field.value, emptyValue),
    [emptyValue, field.value, multiple],
  )

  useEffect(() => {
    const coerced = coerceStoredChoiceValue(multiple, field.value, emptyValue)
    if (!storedChoiceValuesEqual(multiple, field.value, coerced)) {
      field.onChange(coerced)
    }
  }, [emptyValue, field, multiple])

  const onChange = useCallback(
    (next: string | string[] | undefined) => {
      field.onChange(persistChoiceFieldValue(multiple, next))
    },
    [field, multiple],
  )

  return { value, onChange, onBlur: field.onBlur }
}
