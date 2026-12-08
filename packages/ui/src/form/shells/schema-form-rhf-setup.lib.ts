import type { DefaultValues, FieldValues } from 'react-hook-form'

import { buildDefaultValues, type FormItem } from '../field-config'

/** Merges synthesized field defaults with caller overrides (mount-time capture only). */
export function mergeSchemaFormDefaultValues<TFieldValues extends FieldValues>(
  fields: FormItem[],
  defaultValues?: DefaultValues<TFieldValues>,
): DefaultValues<TFieldValues> {
  return { ...buildDefaultValues(fields), ...defaultValues } as DefaultValues<TFieldValues>
}
