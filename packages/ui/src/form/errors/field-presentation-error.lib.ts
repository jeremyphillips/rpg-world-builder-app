import { formatFieldMessage, fieldValidationMessages } from '@rpg/contracts'

import { UNLABELED_FIELD_LABEL } from '../config/field-error-map'
import { resolveFieldErrorMessage } from './resolve-field-error-message'
import type { FormIssue } from './form-issue.types'

/** Shared copy when a revealed issue has no decodable field message. */
export const PRESENTED_FIELD_ERROR_FALLBACK = formatFieldMessage(
  fieldValidationMessages.invalidField({ label: UNLABELED_FIELD_LABEL }),
)

/** Resolves inline field copy for a revealed issue (decode → raw → fallback). */
export function resolvePresentedIssueInlineMessage(
  issue: FormIssue | undefined,
  rhfMessage: unknown,
): string {
  const structuredRaw = issue?.message ?? (typeof rhfMessage === 'string' ? rhfMessage : undefined)
  const decoded = resolveFieldErrorMessage(structuredRaw)
  if (decoded) return decoded
  if (typeof structuredRaw === 'string' && structuredRaw.length > 0) return structuredRaw
  return PRESENTED_FIELD_ERROR_FALLBACK
}
