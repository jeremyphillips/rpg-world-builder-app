/** Canonical OR for leave-guard dirty signals — body divergence plus additive extras. */
export function composeFormLeaveDirty({
  bodyDirty,
  extraUnsavedEdits,
  campaignAccessDirty,
  subclassEdits,
}: {
  bodyDirty: boolean
  extraUnsavedEdits?: boolean
  campaignAccessDirty?: boolean
  subclassEdits?: boolean
}): boolean {
  return (
    bodyDirty ||
    Boolean(subclassEdits) ||
    Boolean(extraUnsavedEdits) ||
    Boolean(campaignAccessDirty)
  )
}
