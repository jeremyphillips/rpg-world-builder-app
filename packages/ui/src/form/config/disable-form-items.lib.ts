import type { FormItem } from '../field-config'

function disableFormItem(item: FormItem): FormItem {
  if (!('kind' in item)) return { ...item, disabled: true }
  switch (item.kind) {
    case 'row':
      return { ...item, fields: item.fields.map((field) => ({ ...field, disabled: true })) }
    case 'group':
      return { ...item, fields: item.fields.map(disableFormItem) }
    case 'columns': {
      const [left, right, ...remaining] = item.columns
      const disableColumn = (column: typeof left) => ({
        ...column,
        fields: column.fields.map(disableFormItem),
      })
      return {
        ...item,
        columns: [disableColumn(left), disableColumn(right), ...remaining.map(disableColumn)],
      }
    }
    case 'dependent':
      return {
        ...item,
        controller: { ...item.controller, disabled: true },
        dependents: {
          ...item.dependents,
          fields: item.dependents.fields.map(disableFormItem),
        },
      }
    case 'array':
      return { ...item, disabled: true }
    case 'slot':
      return { ...item, disabled: true }
    case 'display':
      return item
  }
}

/** Disables leaf controls while preserving values for a read-only form region. */
export function disableFormItems(fields: readonly FormItem[]): FormItem[] {
  return fields.map(disableFormItem)
}
