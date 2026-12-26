import type { FieldPath, FieldValues, UseFormReturn } from 'react-hook-form'

import type { FormIssue } from './form-issue.types'

/** Paints canonical issue paths onto RHF so field chrome can bind before producer slots settle. */
export function paintFormIssuesOnRhf<TFieldValues extends FieldValues>(
  form: UseFormReturn<TFieldValues>,
  issues: readonly Pick<FormIssue, 'path' | 'message'>[],
): void {
  for (const issue of issues) {
    if (!issue.path) continue
    form.setError(issue.path as FieldPath<TFieldValues>, {
      type: 'manual',
      message: issue.message,
    })
  }
}
