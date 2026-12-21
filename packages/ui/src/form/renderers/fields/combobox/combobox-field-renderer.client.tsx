'use client'

import * as React from 'react'
import type { ControllerRenderProps } from 'react-hook-form'

import { ComboboxField } from '../../../../components/field/combobox-field/combobox-field.client'
import type { FieldHintPosition } from '../../../../components/field/anatomy/field.variants'
import type { FieldSize } from '../../../../components/field/anatomy/field.client'
import type {
  ActiveDimensionFilters,
  ComboboxFieldConfig,
  ComboboxFilterDimensionConfig,
} from '../../../field-config'
import { fieldDefaultValue } from '../../../field-config'
import type { FieldValidationProps } from '../../../../components/field/anatomy/field-validation-props'
import { buildFieldShellProps } from '../../field-shell-props.lib'
import { ComboboxFilterToolbar } from './combobox-filter-toolbar.client'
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

const EMPTY_FILTER_SELECTS: readonly ComboboxFilterDimensionConfig[] = []

export interface ComboboxFieldRendererProps extends FieldValidationProps {
  config: ComboboxFieldConfig
  presentationSize: FieldSize
  controlSize: FieldSize
  field: ControllerRenderProps
  id: string
  hint?: string
  hintPosition?: FieldHintPosition
  labelVisibility?: ComboboxFieldConfig['labelVisibility']
  namePrefix?: string
}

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

/** RHF adapter for `ComboboxField` with optional dimension filter toolbar support. */
export function ComboboxFieldRenderer({
  config,
  presentationSize,
  controlSize,
  field,
  id,
  hint,
  hintPosition,
  namePrefix,
  ...validation
}: ComboboxFieldRendererProps) {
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

  return (
    <ComboboxField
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
        {
          sizes: 'both',
          label: 'visible',
        },
      )}
      options={comboboxOptions}
      multiple={config.multiple}
      max={config.max}
      placeholder={config.placeholder}
      closedPlaceholderIntent={config.closedPlaceholderIntent}
      noun={config.noun}
      searchPlaceholder={config.searchPlaceholder}
      recommendation={recommendation}
      value={choiceField.value}
      onChange={choiceField.onChange}
      onBlur={choiceField.onBlur}
      renderSelectedItem={config.renderSelectedItem}
      resolveFilteredOptions={resolveFilteredOptions}
      resolveOptionLabel={config.resolveOptionLabel}
      filter={filter}
      enableSearch={config.enableSearch}
    />
  )
}
