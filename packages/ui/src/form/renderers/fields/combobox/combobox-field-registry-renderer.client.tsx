'use client'

import {
  ComboboxField,
  ComboboxFieldControl,
} from '../../../../components/ui/combobox-field.client'
import { buildFieldShellProps } from '../../field-shell-props.lib'
import { LeafOptionalDisclosureField } from '../../presence/leaf-optional-disclosure-field.client'
import type { RenderArgs } from '../../field-renderer-adapters.client'
import type { FieldValidationProps } from '../../../../components/ui/field-validation-props'
import { useComboboxFieldRendererModel } from './use-combobox-field-renderer-model.client'

const bothSizes = { sizes: 'both', label: 'visible' } as const

function shellForCombobox(args: RenderArgs<'combobox'>, validation: FieldValidationProps) {
  return buildFieldShellProps(
    {
      config: args.config,
      id: args.id,
      hint: args.hint,
      hintPosition: args.hintPosition,
      presentationSize: args.presentationSize,
      controlSize: args.controlSize,
    },
    validation,
    bothSizes,
  )
}

export function ComboboxFieldRegistryRenderer({
  config,
  field,
  leafOptionalDisclosure,
  labelVisibility,
  namePrefix,
  ...args
}: RenderArgs<'combobox'>) {
  const validation = { error: args.error, invalid: args.invalid, describedBy: args.describedBy }
  const shell = shellForCombobox(
    { config, field, leafOptionalDisclosure, labelVisibility, namePrefix, ...args },
    validation,
  )
  const model = useComboboxFieldRendererModel({
    config,
    field,
    controlSize: args.controlSize,
    namePrefix,
  })

  const controlProps = {
    label: config.label,
    options: model.comboboxOptions,
    multiple: model.multiple,
    max: config.max,
    selected: model.selected,
    onChange: model.choiceField.onChange,
    onBlur: model.choiceField.onBlur,
    disabled: config.disabled,
    loading: false,
    size: model.controlSize,
    placeholder: model.resolvedPlaceholder ?? '',
    searchPlaceholder: model.resolvedSearchPlaceholder,
    emptyMessage: 'No options found.',
    enableSearch: config.enableSearch,
    renderSelectedItem: config.renderSelectedItem,
    resolveFilteredOptions: model.resolveFilteredOptions,
    resolveOptionLabel: config.resolveOptionLabel,
    filter: model.filter,
    triggerAccessibleName: leafOptionalDisclosure ? config.label : undefined,
  } as const

  if (leafOptionalDisclosure) {
    return (
      <LeafOptionalDisclosureField
        config={config}
        binding={leafOptionalDisclosure}
        {...shell}
        controlBand="content-sized"
        renderControl={() => (
          <ComboboxFieldControl {...controlProps} triggerAccessibleName={config.label} />
        )}
      />
    )
  }

  return (
    <ComboboxField
      {...shell}
      labelVisibility={labelVisibility}
      options={model.comboboxOptions}
      multiple={model.multiple}
      max={config.max}
      placeholder={config.placeholder}
      closedPlaceholderIntent={config.closedPlaceholderIntent}
      noun={config.noun}
      searchPlaceholder={config.searchPlaceholder}
      recommendation={model.recommendation}
      value={model.choiceField.value}
      onChange={model.choiceField.onChange}
      onBlur={model.choiceField.onBlur}
      renderSelectedItem={config.renderSelectedItem}
      resolveFilteredOptions={model.resolveFilteredOptions}
      resolveOptionLabel={config.resolveOptionLabel}
      filter={model.filter}
      enableSearch={config.enableSearch}
    />
  )
}
