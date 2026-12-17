import { useFormBodyUnsaved } from '@rpg/ui/form'

export interface UseContentFormActionStateOptions {
  mode: 'create' | 'edit'
  pending: boolean
  readOnly?: boolean
}

export interface ContentFormActionState {
  submitDisabled: boolean
  discardDisabled: boolean
  hasUnsavedEdits: boolean
}

/** Catalog create/edit footer enablement — create pending-only; edit uses session baseline divergence. */
export function useContentFormActionState({
  mode,
  pending,
  readOnly = false,
}: UseContentFormActionStateOptions): ContentFormActionState {
  const hasUnsavedEdits = useFormBodyUnsaved()

  if (mode === 'create') {
    return {
      submitDisabled: pending || readOnly,
      discardDisabled: pending,
      hasUnsavedEdits: false,
    }
  }

  return {
    submitDisabled: pending || readOnly || !hasUnsavedEdits,
    discardDisabled: pending || readOnly || !hasUnsavedEdits,
    hasUnsavedEdits,
  }
}
