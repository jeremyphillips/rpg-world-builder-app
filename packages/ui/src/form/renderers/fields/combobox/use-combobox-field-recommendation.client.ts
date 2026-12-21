'use client'

import type { ComboboxFieldConfig } from '../../../field-config'
import { useChoiceFieldRecommendation } from '../use-choice-field-recommendation.client'
import { useChoiceFieldCardinalityBinding } from '../../use-choice-field-cardinality.client'
import { fieldDefaultValue } from '../../../field-config'
import type { ControllerRenderProps } from 'react-hook-form'

/** Resolves combobox recommendations — mutually exclusive layout or choice inputs. */
export function useComboboxFieldRecommendation(
  config: ComboboxFieldConfig,
  field: ControllerRenderProps,
  namePrefix?: string,
) {
  const emptyValue = fieldDefaultValue(config) as string | string[] | undefined
  const multiple = config.multiple ?? true
  const choiceField = useChoiceFieldCardinalityBinding(
    multiple,
    field,
    emptyValue,
    config.omitImplicitDefault,
  )

  return useChoiceFieldRecommendation(config, {
    options: config.options ?? [],
    value: choiceField.value as string | string[] | undefined,
    disabled: config.disabled,
    namePrefix,
  })
}
