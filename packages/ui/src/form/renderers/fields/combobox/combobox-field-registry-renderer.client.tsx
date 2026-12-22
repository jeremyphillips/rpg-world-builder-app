'use client'

import type { ReactElement } from 'react'

import { ComboboxField } from '../../../../components/field/combobox-field/combobox-field.client'
import type { ComboboxFieldConfig } from '../../../field-config'
import { useComboboxFieldRendererModel } from './use-combobox-field-renderer-model.client'
import type { ComboboxControlProjection } from '../../presence/standard-control-projections'
import type { RegisteredFieldChrome } from '../../presence/field-presence.types'

export function ComboboxFieldRegistryRenderer({
  control,
  shell,
  field,
  namePrefix,
  controlSize,
  config,
}: { control: ComboboxControlProjection } & RegisteredFieldChrome): ReactElement {
  const model = useComboboxFieldRendererModel({
    config: config as ComboboxFieldConfig,
    field,
    controlSize,
    namePrefix,
  })

  const { labelActions, ...shellWithoutLabelActions } = shell

  return (
    <ComboboxField
      {...shellWithoutLabelActions}
      labelActions={labelActions}
      labelVisibility={shell.labelVisibility}
      options={model.comboboxOptions}
      multiple={model.multiple}
      max={control.max}
      placeholder={control.placeholder}
      closedPlaceholderIntent={control.closedPlaceholderIntent}
      noun={control.noun}
      searchPlaceholder={control.searchPlaceholder}
      recommendation={model.recommendation}
      value={model.choiceField.value}
      onChange={model.choiceField.onChange}
      onBlur={model.choiceField.onBlur}
      renderSelectedItem={control.renderSelectedItem}
      resolveFilteredOptions={model.resolveFilteredOptions}
      resolveOptionLabel={control.resolveOptionLabel}
      filter={model.filter}
      enableSearch={control.enableSearch}
      loading={(config as ComboboxFieldConfig).loading}
      emptyMessage={(config as ComboboxFieldConfig).emptyMessage}
    />
  )
}
