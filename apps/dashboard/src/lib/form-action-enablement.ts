/**
 * Pure create/edit footer enablement — create is pending/read-only only; edit
 * also requires unsaved baseline divergence.
 */
export function resolveFormActionEnablement({
  mode,
  pending,
  readOnly = false,
  hasUnsavedEdits,
}: {
  mode: 'create' | 'edit'
  pending: boolean
  readOnly?: boolean
  hasUnsavedEdits: boolean
}): {
  submitDisabled: boolean
  discardDisabled: boolean
  hasUnsavedEdits: boolean
} {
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
