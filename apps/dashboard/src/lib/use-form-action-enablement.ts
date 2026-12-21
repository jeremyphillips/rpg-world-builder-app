import type { Control, FieldValues } from 'react-hook-form'
import { useFormBodyUnsaved } from '@rpg/ui/form'

import { resolveFormActionEnablement } from './form-action-enablement'

export type UseFormActionEnablementOptions<TFieldValues extends FieldValues = FieldValues> = {
  mode: 'create' | 'edit'
  pending: boolean
  readOnly?: boolean
  /** When the hook runs outside FormProvider (e.g. modal footer beside the form). */
  control?: Control<TFieldValues>
}

export type FormActionEnablement = {
  submitDisabled: boolean
  discardDisabled: boolean
  hasUnsavedEdits: boolean
}

/**
 * Shared create/edit action enablement for content shells and isolated draft
 * modals. Dirty signal is {@link useFormBodyUnsaved} (session / standalone baseline).
 */
export function useFormActionEnablement<TFieldValues extends FieldValues = FieldValues>({
  mode,
  pending,
  readOnly = false,
  control,
}: UseFormActionEnablementOptions<TFieldValues>): FormActionEnablement {
  const hasUnsavedEdits = useFormBodyUnsaved({ control })

  return resolveFormActionEnablement({
    mode,
    pending,
    readOnly,
    hasUnsavedEdits,
  })
}
