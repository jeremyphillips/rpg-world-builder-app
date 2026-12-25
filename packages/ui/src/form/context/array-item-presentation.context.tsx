'use client'

import * as React from 'react'

import { resolvePresentedIssueInlineMessage } from '../errors/field-presentation-error.lib'
import { resolveFieldErrorMessage } from '../errors/resolve-field-error-message'
import {
  findRoutedIssueForFieldPath,
  resolveFieldIssueDisplayMessage,
} from '../errors/resolve-field-issue.lib'
import {
  isFieldPathEligibleForPresentation,
  isPresentationSessionExpanded,
  issueMatchesFieldPath,
  shouldShowFieldErrorPresentation,
} from '../errors/resolve-field-error-presentation.lib'
import { useFormValidationPresentation } from '../hooks/use-form-validation-presentation.client'

export type ErrorPlacement = 'auto' | 'field' | 'row'

export interface ArrayItemPresentationContextValue {
  /** When true, StandardFieldRenderer passes error=undefined and invalid=true */
  suppressFieldErrorText: boolean
  /** Stable id of the row summary element for aria-describedby wiring */
  rowSummaryId: string | undefined
}

export const ArrayItemPresentationContext = React.createContext<ArrayItemPresentationContextValue>({
  suppressFieldErrorText: false,
  rowSummaryId: undefined,
})

/** Whether per-field error text should be suppressed for the current layout. */
export function resolveErrorPlacement(
  errorPlacement: ErrorPlacement | undefined,
  _variant: 'compact' | 'detailed',
  _isHorizontalRow: boolean,
): boolean {
  if (errorPlacement === 'field') return false
  if (errorPlacement === 'row') return true
  return false
}

export interface FieldErrorPresentation {
  error: string | undefined
  invalid: boolean | undefined
  describedBy: string | undefined
}

export type FieldValidationPresentationState = Pick<
  ReturnType<typeof useFormValidationPresentation>,
  | 'issues'
  | 'hasAttemptedSubmit'
  | 'hasAttemptedPublish'
  | 'publishPresentationEnabled'
  | 'validationPresentation'
  | 'inactivePaths'
  | 'revealedPaths'
>

export function resolvePresentedFieldError(
  message: unknown,
  fieldPath: string | undefined,
  presentation: FieldValidationPresentationState,
): Pick<FieldErrorPresentation, 'error' | 'invalid'> & { hasError: boolean } {
  const pathMatchedIssue =
    fieldPath !== undefined
      ? presentation.issues.find((issue) => issueMatchesFieldPath(issue, fieldPath))
      : undefined
  const issueMessage =
    fieldPath !== undefined
      ? (resolveFieldIssueDisplayMessage(fieldPath, presentation.issues) ??
        (pathMatchedIssue ? resolveFieldErrorMessage(pathMatchedIssue.message) : undefined))
      : undefined
  const rawRhfMessage =
    typeof message === 'string'
      ? message
      : message && typeof message === 'object' && 'message' in message
        ? (message as { message?: unknown }).message
        : undefined
  const rhfMessage = resolveFieldErrorMessage(
    typeof rawRhfMessage === 'string' ? rawRhfMessage : undefined,
  )
  const underlyingMessage = fieldPath !== undefined ? (issueMessage ?? rhfMessage) : rhfMessage
  const session = {
    validationPresentation: presentation.validationPresentation,
    hasAttemptedSubmit: presentation.hasAttemptedSubmit,
    hasAttemptedPublish: presentation.hasAttemptedPublish,
    publishPresentationEnabled: presentation.publishPresentationEnabled,
  }
  const eligible =
    fieldPath === undefined ||
    isFieldPathEligibleForPresentation(fieldPath, presentation.inactivePaths)
  const hasUnderlyingIssue =
    Boolean(underlyingMessage) ||
    (fieldPath !== undefined &&
      (findRoutedIssueForFieldPath(presentation.issues, fieldPath) !== undefined ||
        pathMatchedIssue !== undefined))
  const hasError = hasUnderlyingIssue && eligible
  const showPresentation =
    fieldPath !== undefined
      ? shouldShowFieldErrorPresentation(
          fieldPath,
          session,
          presentation.inactivePaths,
          presentation.revealedPaths,
        )
      : Boolean(underlyingMessage)
  const routedIssue =
    fieldPath !== undefined
      ? (findRoutedIssueForFieldPath(presentation.issues, fieldPath) ?? pathMatchedIssue)
      : undefined
  const visibleError =
    showPresentation && hasError
      ? (underlyingMessage ?? resolvePresentedIssueInlineMessage(routedIssue, message))
      : undefined
  const sessionExpanded = isPresentationSessionExpanded(session)
  const publishAttempted =
    presentation.publishPresentationEnabled &&
    (presentation.hasAttemptedPublish || presentation.hasAttemptedSubmit)
  const showInvalidChrome =
    (publishAttempted &&
      eligible &&
      Boolean(pathMatchedIssue ?? routedIssue) &&
      hasUnderlyingIssue) ||
    (hasError && (showPresentation || (sessionExpanded && Boolean(rhfMessage))))

  return {
    error: visibleError,
    invalid: showInvalidChrome ? true : undefined,
    hasError,
  }
}

/** Maps a raw RHF / publish issue to field presentation props (no React hook). */
export function resolvePresentedFieldValidation(
  message: unknown,
  fieldPath: string | undefined,
  presentation: FieldValidationPresentationState,
  suppressFieldErrorText: boolean,
  rowSummaryId: string | undefined,
): FieldErrorPresentation {
  const { error, invalid, hasError } = resolvePresentedFieldError(message, fieldPath, presentation)

  return {
    error: suppressFieldErrorText ? undefined : error,
    invalid,
    describedBy: suppressFieldErrorText && hasError ? rowSummaryId : undefined,
  }
}

/** Maps a raw RHF error message to visible/suppressed field presentation props. */
export function useFieldErrorPresentation(
  message: unknown,
  fieldPath?: string,
): FieldErrorPresentation {
  const { suppressFieldErrorText, rowSummaryId } = React.useContext(ArrayItemPresentationContext)
  const presentation = useFormValidationPresentation()

  return resolvePresentedFieldValidation(
    message,
    fieldPath,
    presentation,
    suppressFieldErrorText,
    rowSummaryId,
  )
}

/** Combines multiple field errors with suppression semantics. */
export function useCombinedFieldErrorPresentation(
  fieldPath: string | undefined,
  ..._messages: Array<unknown>
): FieldErrorPresentation {
  const { suppressFieldErrorText, rowSummaryId } = React.useContext(ArrayItemPresentationContext)
  const presentation = useFormValidationPresentation()
  const { error, invalid, hasError } = resolvePresentedFieldError(
    undefined,
    fieldPath,
    presentation,
  )

  return {
    error: suppressFieldErrorText ? undefined : error,
    invalid,
    describedBy: suppressFieldErrorText && hasError ? rowSummaryId : undefined,
  }
}
