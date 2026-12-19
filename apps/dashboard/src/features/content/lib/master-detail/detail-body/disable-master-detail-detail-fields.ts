import type { FormItem } from '@rpg/ui/form'

function disableFormItem(item: FormItem): FormItem {
  if ('kind' in item) {
    if (item.kind === 'group' || item.kind === 'row' || item.kind === 'columns') {
      return {
        ...item,
        fields: item.fields?.map(disableFormItem),
      }
    }
    if (item.kind === 'dependent') {
      return {
        ...item,
        controller: disableFormItem(item.controller) as typeof item.controller,
        dependents: {
          ...item.dependents,
          fields: item.dependents.fields.map(disableFormItem),
        },
      }
    }
    if (item.kind === 'array') {
      return {
        ...item,
        disabled: true,
        itemFields: item.itemFields?.map(disableFormItem) ?? item.itemFields,
      }
    }
    if (item.kind === 'slot') {
      return { ...item, disabled: true }
    }
  }
  return { ...item, disabled: true }
}

/** Disables leaf controls while preserving values for campaign-excluded master-detail rows. */
export function disableMasterDetailDetailFields(fields: readonly FormItem[]): FormItem[] {
  return fields.map(disableFormItem)
}
