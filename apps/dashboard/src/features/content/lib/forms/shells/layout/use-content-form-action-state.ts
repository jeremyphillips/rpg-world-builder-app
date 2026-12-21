import type { Control, FieldValues } from 'react-hook-form'

import {
  useFormActionEnablement,
  type FormActionEnablement,
  type UseFormActionEnablementOptions,
} from '@/lib/use-form-action-enablement'

export type UseContentFormActionStateOptions<TFieldValues extends FieldValues = FieldValues> =
  UseFormActionEnablementOptions<TFieldValues>

export type ContentFormActionState = FormActionEnablement

/**
 * Catalog create/edit footer enablement — thin alias of
 * {@link useFormActionEnablement} for content shells.
 */
export function useContentFormActionState<TFieldValues extends FieldValues = FieldValues>(
  options: UseContentFormActionStateOptions<TFieldValues> & { control?: Control<TFieldValues> },
): ContentFormActionState {
  return useFormActionEnablement(options)
}
