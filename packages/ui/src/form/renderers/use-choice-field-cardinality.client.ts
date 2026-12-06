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
  // Optional single-select chips/combobox use `undefined` (see fieldDefaultValue) so optional
  // Zod enums validate; only required singles use the empty-string sentinel.
  const displayEmpty = emptyValue ?? (multiple === false ? undefined : EMPTY_CHOICES)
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
