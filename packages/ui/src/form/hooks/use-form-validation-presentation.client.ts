'use client'

import * as React from 'react'
import { useWatch } from 'react-hook-form'

import type { ArrayItemIssueGroup } from '../errors/form-issue.types'
import { groupIssuesForItemPrefix } from '../errors/group-form-issues'
import type { FormItem } from '../field-config'
import { collectArraySections, resolveSectionFieldOrder } from '../errors/resolve-field-order'
import {
  expandRevealKeysToLivePaths,
  encodeFieldPathAsRevealKey,
} from '../errors/validation-session-reveal-keys.lib'
import {
  isPathRevealed,
  isPresentationSessionExpanded,
  shouldShowFieldErrorPresentation,
} from '../errors/resolve-field-error-presentation.lib'
import { useFormUiContext } from '../context/form-ui.context'
import { useFormValidationSessionProjection } from './use-form-validation-session-projection.client'

export function useFormValidationPresentation(fieldsOverride?: FormItem[]) {
  const session = useFormValidationSessionProjection(fieldsOverride)
  const { validationSessionRevealedPaths } = useFormUiContext()
  const {
    fields,
    issues,
    inactivePaths,
    hasAttemptedSubmit,
    hasAttemptedPublish,
    publishPresentationEnabled,
    validationPresentation,
  } = session
  const formValues = (useWatch() ?? {}) as Record<string, unknown>
  const revealedPaths = React.useMemo(
    () => expandRevealKeysToLivePaths(validationSessionRevealedPaths, fields, formValues),
    [fields, formValues, validationSessionRevealedPaths],
  )
  const arraySections = React.useMemo(
    () => collectArraySections(fields, formValues),
    [fields, formValues],
  )

  const sessionFlags = React.useMemo(
    () => ({
      validationPresentation,
      hasAttemptedSubmit,
      hasAttemptedPublish,
      publishPresentationEnabled,
    }),
    [validationPresentation, hasAttemptedSubmit, hasAttemptedPublish, publishPresentationEnabled],
  )

  const sessionExpanded = isPresentationSessionExpanded(sessionFlags)

  const shouldShowFieldError = React.useCallback(
    (fieldPath: string | undefined) =>
      shouldShowFieldErrorPresentation(fieldPath, sessionFlags, inactivePaths, revealedPaths),
    [inactivePaths, revealedPaths, sessionFlags],
  )

  const shouldShowRowIssues = React.useCallback(
    (itemPrefix: string, group: Pick<ArrayItemIssueGroup, 'totalCount'>) => {
      if (group.totalCount === 0) return false
      if (sessionExpanded) return true
      if (isPathRevealed(itemPrefix, revealedPaths)) return true
      const rowRevealKey = encodeFieldPathAsRevealKey(itemPrefix, arraySections, formValues)
      return validationSessionRevealedPaths.has(rowRevealKey)
    },
    [arraySections, formValues, revealedPaths, sessionExpanded, validationSessionRevealedPaths],
  )

  return {
    fields,
    issues,
    inactivePaths,
    isPresentationSessionExpanded: sessionExpanded,
    shouldShowFieldError,
    hasAttemptedSubmit,
    hasAttemptedPublish,
    publishPresentationEnabled,
    validationPresentation,
    revealedPaths,
    shouldShowRowIssues,
  }
}

export function useArrayItemIssues(
  arrayPath: string,
  itemPrefix: string,
  itemIndex: number,
): ArrayItemIssueGroup {
  const { issues, fields } = useFormValidationPresentation()
  const formValues = useWatch() as Record<string, unknown>
  const fieldOrder = React.useMemo(() => {
    const section = collectArraySections(fields, formValues ?? {}).find(
      (entry) => entry.fullName === arrayPath,
    )
    return resolveSectionFieldOrder(section, itemIndex)
  }, [arrayPath, fields, formValues, itemIndex])

  return React.useMemo(
    () => groupIssuesForItemPrefix(issues, itemPrefix, arrayPath, itemIndex, fieldOrder),
    [issues, itemPrefix, arrayPath, itemIndex, fieldOrder],
  )
}
