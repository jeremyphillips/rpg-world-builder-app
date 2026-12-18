import type { FieldValues, UseFormReturn } from 'react-hook-form'

const persistBaselineResetForms = new WeakSet<UseFormReturn<FieldValues>>()
const persistAcknowledgedResetEpochForms = new WeakSet<UseFormReturn<FieldValues>>()
const persistAcknowledgedResetDocuments = new WeakMap<
  UseFormReturn<FieldValues>,
  Record<string, unknown>
>()

function getValueAtPath(values: Record<string, unknown>, path: string): unknown {
  const segments = path.split('.')
  let current: unknown = values
  for (const segment of segments) {
    if (current === null || typeof current !== 'object') return undefined
    if (Array.isArray(current)) {
      const index = Number(segment)
      if (!Number.isInteger(index)) return undefined
      current = current[index]
      continue
    }
    current = (current as Record<string, unknown>)[segment]
  }
  return current
}

function areFieldValuesEqualAtPath(
  left: Record<string, unknown>,
  right: Record<string, unknown>,
  path: string,
): boolean {
  return JSON.stringify(getValueAtPath(left, path)) === JSON.stringify(getValueAtPath(right, path))
}

function areAuthoringSnapshotsEqual(
  left: Record<string, unknown>,
  right: Record<string, unknown>,
): boolean {
  const keys = new Set([...Object.keys(left), ...Object.keys(right)])
  for (const key of keys) {
    if (JSON.stringify(left[key]) !== JSON.stringify(right[key])) {
      return false
    }
  }
  return true
}

/** Marks the next pathless reset on this form as the post-persist baseline sync (no stamp bump). */
export function markContentFormPersistBaselineReset<TFieldValues extends FieldValues>(
  form: UseFormReturn<TFieldValues>,
  acknowledgedResetDocument?: Record<string, unknown>,
): void {
  const formRef = form as UseFormReturn<FieldValues>
  persistBaselineResetForms.add(formRef)
  if (acknowledgedResetDocument !== undefined) {
    persistAcknowledgedResetEpochForms.add(formRef)
    persistAcknowledgedResetDocuments.set(formRef, acknowledgedResetDocument)
  }
}

export function hasContentFormPersistBaselineResetPending<TFieldValues extends FieldValues>(
  form: UseFormReturn<TFieldValues>,
): boolean {
  return persistBaselineResetForms.has(form as UseFormReturn<FieldValues>)
}

export function consumeContentFormPersistBaselineReset<TFieldValues extends FieldValues>(
  form: UseFormReturn<TFieldValues>,
): boolean {
  const formRef = form as UseFormReturn<FieldValues>
  if (!persistBaselineResetForms.has(formRef)) return false
  persistBaselineResetForms.delete(formRef)
  return true
}

/** Active from acknowledged server baseline reset until the persist window closes. */
export function hasContentFormPersistAcknowledgedResetEpochActive<TFieldValues extends FieldValues>(
  form: UseFormReturn<TFieldValues>,
): boolean {
  return persistAcknowledgedResetEpochForms.has(form as UseFormReturn<FieldValues>)
}

export function getContentFormPersistAcknowledgedResetDocument<TFieldValues extends FieldValues>(
  form: UseFormReturn<TFieldValues>,
): Record<string, unknown> | undefined {
  return persistAcknowledgedResetDocuments.get(form as UseFormReturn<FieldValues>)
}

/** Ends the attempt-scoped acknowledged-reset epoch when `persistingRef` returns to zero. */
export function endContentFormPersistAcknowledgedResetEpoch<TFieldValues extends FieldValues>(
  form: UseFormReturn<TFieldValues>,
): void {
  const formRef = form as UseFormReturn<FieldValues>
  persistAcknowledgedResetEpochForms.delete(formRef)
  persistAcknowledgedResetDocuments.delete(formRef)
}

/**
 * Whether a named-field watch during an in-flight persist reflects user-authored divergence.
 * Reset-originated notifications (including deferred field watches) must not supersede.
 */
export function isPersistWindowNamedFieldUserAuthoredDivergence<TFieldValues extends FieldValues>(
  form: UseFormReturn<TFieldValues>,
  fieldName: string,
  persistStartSnapshotJson: string | null,
): boolean {
  if (persistStartSnapshotJson === null || fieldName.length === 0) return true
  const snapshot = JSON.parse(persistStartSnapshotJson) as Record<string, unknown>
  const live = form.getValues() as Record<string, unknown>
  if (areFieldValuesEqualAtPath(live, snapshot, fieldName)) {
    return false
  }
  if (hasContentFormPersistAcknowledgedResetEpochActive(form)) {
    const acknowledged = getContentFormPersistAcknowledgedResetDocument(form)
    if (acknowledged && areFieldValuesEqualAtPath(live, acknowledged, fieldName)) {
      return false
    }
  }
  return true
}

/**
 * Whether a pathless (whole-form) watch during an in-flight persist reflects user-authored divergence.
 * Reset-originated notifications must not supersede when live values match the acknowledged reset document.
 */
export function isPersistWindowWholeFormUserAuthoredDivergence<TFieldValues extends FieldValues>(
  form: UseFormReturn<TFieldValues>,
  persistStartSnapshotJson: string | null,
): boolean {
  if (persistStartSnapshotJson === null) return false
  const snapshot = JSON.parse(persistStartSnapshotJson) as Record<string, unknown>
  const live = form.getValues() as Record<string, unknown>
  if (areAuthoringSnapshotsEqual(live, snapshot)) {
    return false
  }
  if (hasContentFormPersistAcknowledgedResetEpochActive(form)) {
    const acknowledged = getContentFormPersistAcknowledgedResetDocument(form)
    if (acknowledged && areAuthoringSnapshotsEqual(live, acknowledged)) {
      return false
    }
  }
  return true
}
