import type { FormItem } from '@rpg/ui/form'
import { disableFormItems as disableFormItemsFromUi } from '@rpg/ui/form'

/** Applies `disabled` to every leaf field in a form definition. */
export function disableFormItems(items: FormItem[], disabled: boolean): FormItem[] {
  if (!disabled) return items
  return disableFormItemsFromUi(items)
}
