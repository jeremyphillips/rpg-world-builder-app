'use client'

import * as React from 'react'
import type { ControllerRenderProps } from 'react-hook-form'

import { normalizeSelected } from '../../../../components/field/combobox-field/combobox-field.lib'
import type { FieldSize } from '../../../../components/field/anatomy/field.client'
import {
  resolveFieldPlaceholder,
  resolveFieldSearchPlaceholder,
} from '../../../config/field-placeholder.lib'
import type {
  ActiveDimensionFilters,
  ComboboxFieldConfig,
  ComboboxFilterDimensionConfig,
} from '../../../field-config'
import { fieldDefaultValue } from '../../../field-config'
import type { ResolveComboboxFilteredOptions } from '../../../../components/field/combobox-field/combobox-field.types'
import {
  activeDimensionFiltersEqual,
  composeComboboxResolveFilteredOptionsFromActive,
  reconcileActiveDimensionFilters,
  resolveInitialActiveDimensionFilters,
  toComboboxFieldOptions,
  toFieldOptions,
} from './combobox-field-form.lib'
import { useComboboxFieldRecommendation } from './use-combobox-field-recommendation.client'
import { useChoiceFieldCardinalityBinding } from '../../use-choice-field-cardinality.client'
import { ComboboxFilterToolbar } from './combobox-filter-toolbar.client'

const EMPTY_FILTER_SELECTS: readonly ComboboxFilterDimensionConfig[] = []

function useComboboxDimensionFilters(config: ComboboxFieldConfig) {
  const dimensionConfigsKey = React.useMemo(
    () => JSON.stringify(config.filterSelects ?? EMPTY_FILTER_SELECTS),
    [config.filterSelects],
  )
  const dimensionConfigs = React.useMemo(
    () => config.filterSelects ?? EMPTY_FILTER_SELECTS,
    [dimensionConfigsKey],
  )

  const [active, setActive] = React.useState<ActiveDimensionFilters>(() =>
    resolveInitialActiveDimensionFilters(dimensionConfigs),
  )
  const [lastDimensionConfigsKey, setLastDimensionConfigsKey] = React.useState(dimensionConfigsKey)

  if (lastDimensionConfigsKey !== dimensionConfigsKey) {
    setLastDimensionConfigsKey(dimensionConfigsKey)
    const next = reconcileActiveDimensionFilters(active, dimensionConfigs)
    if (!activeDimensionFiltersEqual(active, next)) {
      setActive(next)
    }
  }

  return { dimensionConfigs, active, setActive }
}

export function useComboboxFieldRendererModel({
  config,
  field,
  controlSize,
  namePrefix,
}: {
  config: ComboboxFieldConfig
  field: ControllerRenderProps
  controlSize: FieldSize
  namePrefix?: string
}) {
  const { recommendation, options: recommendationOptions } = useComboboxFieldRecommendation(
    config,
    field,
    namePrefix,
  )
  const emptyValue = fieldDefaultValue(config) as string | string[] | undefined
  const choiceField = useChoiceFieldCardinalityBinding(
    config.multiple,
    field,
    emptyValue,
    config.omitImplicitDefault,
  )

  const comboboxOptions = React.useMemo(
    () => toComboboxFieldOptions(recommendationOptions),
    [recommendationOptions],
  )

  const { dimensionConfigs, active, setActive } = useComboboxDimensionFilters(config)

  const resolveFilteredOptions = React.useMemo((): ResolveComboboxFilteredOptions | undefined => {
    if (dimensionConfigs.length === 0) {
      if (!config.resolveFilteredOptions) return undefined
      return (options, query, selected) =>
        toComboboxFieldOptions(
          config.resolveFilteredOptions!(toFieldOptions(options), query, selected),
        )
    }

    const formResolver = composeComboboxResolveFilteredOptionsFromActive(
      active,
      config.resolveFilteredOptions,
    )
    return (options, query, selected) =>
      toComboboxFieldOptions(formResolver(toFieldOptions(options), query, selected))
  }, [active, dimensionConfigs.length, config.resolveFilteredOptions])

  const filter =
    dimensionConfigs.length > 0 ? (
      <ComboboxFilterToolbar
        dimensionConfigs={dimensionConfigs}
        active={active}
        onActiveChange={setActive}
      />
    ) : undefined

  const multiple = config.multiple ?? true
  const selected = React.useMemo(
    () => normalizeSelected(multiple, choiceField.value),
    [choiceField.value, multiple],
  )

  const resolvedPlaceholder = resolveFieldPlaceholder(
    {
      label: config.label,
      noun: config.noun,
      intent: config.closedPlaceholderIntent,
      category: multiple ? 'multi' : 'choice',
    },
    config.placeholder,
  )
  const resolvedSearchPlaceholder = resolveFieldSearchPlaceholder(
    { label: config.label, noun: config.noun },
    config.searchPlaceholder,
  )

  return {
    recommendation,
    comboboxOptions,
    multiple,
    selected,
    choiceField,
    resolveFilteredOptions,
    filter,
    resolvedPlaceholder,
    resolvedSearchPlaceholder,
    controlSize,
  }
}
