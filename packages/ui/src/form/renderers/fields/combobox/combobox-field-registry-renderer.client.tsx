'use client'

import type { ReactElement } from 'react'

import { ComboboxField } from '../../../../components/field/combobox-field/combobox-field.client'
import type { ComboboxFieldConfig } from '../../../field-config'
import { useComboboxFieldRendererModel } from './use-combobox-field-renderer-model.client'
import type { ComboboxControlProjection } from '../../presence/standard-control-projections'
import type { RegisteredFieldChrome } from '../../presence/field-presence.types'

export function renderComboboxField({
  control,
  shell,
  field,
  namePrefix,
  controlSize,
}: { control: ComboboxControlProjection } & RegisteredFieldChrome): ReactElement {
  const model = useComboboxFieldRendererModel({
    config: control as ComboboxFieldConfig,
    field,
    controlSize,
    namePrefix,
  })

  return (
    <ComboboxField
      {...shell}
      labelVisibility={shell.labelVisibility}
      options={model.comboboxOptions}
      multiple={model.multiple}
      max={control.max}
      placeholder={control.placeholder}
      closedPlaceholderIntent={control.closedPlaceholderIntent}
      noun={control.noun}
      searchPlaceholder={control.searchPlaceholder}
      recommendation={model.recommendation ?? control.recommendation}
      value={model.choiceField.value}
      onChange={model.choiceField.onChange}
      onBlur={model.choiceField.onBlur}
      renderSelectedItem={control.renderSelectedItem}
      resolveFilteredOptions={model.resolveFilteredOptions}
      resolveOptionLabel={control.resolveOptionLabel}
      filter={model.filter}
      enableSearch={control.enableSearch}
    />
  )
}
