import { dedupeFormIssues } from '../lifecycle/form-validation-producer-session.lib'
import type { FormIssue } from './form-issue.types'

function issuePresentationKey(issue: FormIssue): string {
  return issue.presentationPath ?? issue.path
}

/** Distinct routed reasons on one owner may share a presentation path. */
export function issuePresentationMergeKey(issue: FormIssue): string {
  const message = issue.message ?? ''
  const ruleId = issue.ruleId ?? ''
  return `${issuePresentationKey(issue)}\0${message}\0${ruleId}`
}

/** Keeps routed primary issues while filling gaps from a secondary issue list. */
export function mergePresentationIssues(
  primary: readonly FormIssue[],
  secondary: readonly FormIssue[],
): FormIssue[] {
  if (primary.length === 0) return [...secondary]
  if (secondary.length === 0) return [...primary]
  const covered = new Set(primary.map(issuePresentationMergeKey))
  const extras = secondary.filter((issue) => !covered.has(issuePresentationMergeKey(issue)))
  return dedupeFormIssues([...primary, ...extras])
}
