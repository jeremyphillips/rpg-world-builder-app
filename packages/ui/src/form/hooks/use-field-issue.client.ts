'use client'

import * as React from 'react'

import {
  resolveFieldIssueDisplayMessage,
  findRoutedIssueForFieldPath,
} from '../errors/resolve-field-issue.lib'
import {
  isFieldPathEligibleForPresentation,
  shouldShowFieldErrorPresentation,
} from '../errors/resolve-field-error-presentation.lib'
import { useFormUiContext } from '../context/form-ui.context'
import { expandRevealKeysToLivePaths } from '../errors/validation-session-reveal-keys.lib'
import { useFormValidationSessionProjection } from './use-form-validation-session-projection.client'
import { useWatch } from 'react-hook-form'

export type UseFieldIssueOptions = {
  /** Whether the control should show invalid chrome when an issue exists. */
  eligible?: boolean
}

export type FieldIssuePresentation = {
  message: string | undefined
  invalid: boolean | undefined
  hasIssue: boolean
}

/** Routed validation state for one bound control path. */
export function useFieldIssue(
  fieldPath: string | undefined,
  options: UseFieldIssueOptions = {},
): FieldIssuePresentation {
  const presentation = useFormValidationSessionProjection()
  const { fields, validationSessionRevealedPaths } = useFormUiContext()
  const formValues = (useWatch() ?? {}) as Record<string, unknown>
  const revealedPaths = React.useMemo(
    () => expandRevealKeysToLivePaths(validationSessionRevealedPaths, fields, formValues),
    [fields, formValues, validationSessionRevealedPaths],
  )
  const eligible =
    options.eligible ??
    (fieldPath === undefined ||
      isFieldPathEligibleForPresentation(fieldPath, presentation.inactivePaths))

  const message = React.useMemo(() => {
    if (!fieldPath || !eligible) return undefined
    const decoded = resolveFieldIssueDisplayMessage(fieldPath, presentation.issues)
    if (!decoded) return undefined

    const session = {
      validationPresentation: presentation.validationPresentation,
      hasAttemptedSubmit: presentation.hasAttemptedSubmit,
      hasAttemptedPublish: presentation.hasAttemptedPublish,
      publishPresentationEnabled: presentation.publishPresentationEnabled,
    }
    const visible = shouldShowFieldErrorPresentation(
      fieldPath,
      session,
      presentation.inactivePaths,
      revealedPaths,
    )

    return visible ? decoded : undefined
  }, [
    eligible,
    fieldPath,
    presentation.hasAttemptedPublish,
    presentation.hasAttemptedSubmit,
    presentation.inactivePaths,
    presentation.issues,
    presentation.publishPresentationEnabled,
    presentation.validationPresentation,
    revealedPaths,
  ])

  const hasIssue = React.useMemo(() => {
    if (!fieldPath || !eligible) return false
    return (
      Boolean(resolveFieldIssueDisplayMessage(fieldPath, presentation.issues)) ||
      findRoutedIssueForFieldPath(presentation.issues, fieldPath) !== undefined
    )
  }, [eligible, fieldPath, presentation.issues])

  const showPresentation = Boolean(message)

  return {
    message,
    invalid: showPresentation && hasIssue ? true : undefined,
    hasIssue,
  }
}
