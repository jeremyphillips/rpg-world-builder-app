import { SelectContent, SelectGroup, SelectItem, SelectLabel } from '@rpg/ui'
import {
  flattenSelectFieldOptions,
  isFieldOptionGroup,
  type FieldOption,
  type SelectFieldOptionListItem,
} from '@rpg/ui/form'

function optionAccessibleLabel(option: FieldOption): string {
  if (!option.trailing?.text) return option.label
  return `${option.label} ${option.trailing.text}`
}

function renderAbilityReferenceOption(option: FieldOption) {
  return (
    <SelectItem
      key={option.value}
      value={option.value}
      disabled={option.disabled}
      textValue={optionAccessibleLabel(option)}
    >
      {optionAccessibleLabel(option)}
    </SelectItem>
  )
}

export function renderAbilityReferenceSelectContent(options: SelectFieldOptionListItem[]) {
  return (
    <SelectContent>
      {options.map((item) => {
        if (isFieldOptionGroup(item)) {
          return (
            <SelectGroup key={item.label}>
              <SelectLabel>{item.label}</SelectLabel>
              {item.options.map((option) => renderAbilityReferenceOption(option))}
            </SelectGroup>
          )
        }
        return renderAbilityReferenceOption(item)
      })}
    </SelectContent>
  )
}

export function findAbilityReferenceOptionLabel(
  options: SelectFieldOptionListItem[],
  value: string,
): string | undefined {
  const flat = flattenSelectFieldOptions(options)
  const match = flat.find((option) => option.value === value)
  return match ? optionAccessibleLabel(match) : undefined
}
