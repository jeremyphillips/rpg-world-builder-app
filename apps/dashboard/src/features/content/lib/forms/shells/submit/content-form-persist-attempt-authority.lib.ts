import type { FormActionAttempt } from '@rpg/ui/form'
import type React from 'react'

/**
 * Whether a persist completion may repaint session baseline. Aligns with
 * {@link runContentFormCommitAttempt} post-persist success: trailing `attemptId`
 * wins; user edits mid-persist block; snapshot stamp drift alone does not block.
 */
export function createContentFormPersistAttemptAuthority(
  attempt: FormActionAttempt,
  readCurrent: () => FormActionAttempt,
  persistSupersededRef: React.RefObject<boolean>,
): () => boolean {
  return () => {
    if (persistSupersededRef.current) return false
    return readCurrent().attemptId === attempt.attemptId
  }
}

/** Whether post-mutation baseline sync may run; mid-persist user edits only. */
export function createContentFormPersistBaselineAuthority(
  persistSupersededRef: React.RefObject<boolean>,
): () => boolean {
  return () => !persistSupersededRef.current
}
