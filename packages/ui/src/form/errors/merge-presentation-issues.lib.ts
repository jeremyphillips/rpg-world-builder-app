import { dedupeFormIssues } from '../lifecycle/form-validation-producer-session.lib'
import type { FormIssue } from './form-issue.types'

function issuePresentationKey(issue: FormIssue): string {
  return issue.presentationPath ?? issue.path
}

/** Keeps routed primary issues while filling gaps from a secondary issue list. */
export function mergePresentationIssues(
  primary: readonly FormIssue[],
  secondary: readonly FormIssue[],
): FormIssue[] {
  if (primary.length === 0) return [...secondary]
  if (secondary.length === 0) return [...primary]
  const covered = new Set(primary.map(issuePresentationKey))
  const extras = secondary.filter((issue) => !covered.has(issuePresentationKey(issue)))
  return dedupeFormIssues([...primary, ...extras])
}
