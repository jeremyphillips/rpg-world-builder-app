'use client'

import { useCallback, useEffect, useMemo } from 'react'
import type { ControllerRenderProps, FieldValues } from 'react-hook-form'

import {
  coerceStoredChoiceValue,
  persistChoiceFieldValue,
  storedChoiceValuesEqual,
} from '../config/choice-field-value.lib'

const EMPTY_CHOICES: string[] = []

/** Keeps combobox and chips controls writing scalar or string[] values matching `multiple`. */
export function useChoiceFieldCardinalityBinding(
  multiple: boolean | undefined,
  field: ControllerRenderProps<FieldValues, string>,
  emptyValue: string | string[] | undefined,
  omitImplicitDefault?: boolean,
): {
  value: string | string[] | undefined
  onChange: (next: string | string[] | undefined) => void
  onBlur: ControllerRenderProps<FieldValues, string>['onBlur']
} {
  const displayEmpty = emptyValue ?? (multiple === false ? '' : EMPTY_CHOICES)
  const value = useMemo(
    () => coerceStoredChoiceValue(multiple, field.value, displayEmpty),
    [displayEmpty, field.value, multiple],
  )

  useEffect(() => {
    if (omitImplicitDefault && field.value === undefined) return
    const coerced = coerceStoredChoiceValue(multiple, field.value, displayEmpty)
    if (!storedChoiceValuesEqual(multiple, field.value, coerced)) {
      field.onChange(coerced)
    }
  }, [displayEmpty, field, multiple, omitImplicitDefault])

  const onChange = useCallback(
    (next: string | string[] | undefined) => {
      field.onChange(persistChoiceFieldValue(multiple, next))
    },
    [field, multiple],
  )

  return { value, onChange, onBlur: field.onBlur }
}
