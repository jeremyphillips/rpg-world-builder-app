'use client'

import * as React from 'react'
import { useWatch } from 'react-hook-form'

import type { ArrayItemIssueGroup } from '../errors/form-issue.types'
import { groupIssuesForItemPrefix } from '../errors/group-form-issues'
import type { FormItem } from '../field-config'
import { collectArraySections, resolveSectionFieldOrder } from '../errors/resolve-field-order'
import {
  isPresentationSessionExpanded,
  shouldShowFieldErrorPresentation,
} from '../errors/resolve-field-error-presentation.lib'
import { useFormUiContext } from '../context/form-ui.context'
import { useFormValidationSessionProjection } from './use-form-validation-session-projection.client'

function walkTouched(node: unknown, prefix: string, touchedPaths: string[]): void {
  if (node === true) {
    if (prefix) touchedPaths.push(prefix)
    return
  }

  if (Array.isArray(node)) {
    node.forEach((entry, index) => {
      if (entry === undefined || entry === null) return
      walkTouched(entry, `${prefix}.${index}`, touchedPaths)
    })
    return
  }

  if (typeof node !== 'object' || node === null) return

  for (const [key, value] of Object.entries(node)) {
    if (value === undefined || value === null) continue
    const nextPath = prefix ? `${prefix}.${key}` : key
    walkTouched(value, nextPath, touchedPaths)
  }
}

function flattenTouchedPaths(touchedFields: unknown): string[] {
  const paths: string[] = []
  walkTouched(touchedFields, '', paths)
  return paths
}

function isItemPrefixTouched(itemPrefix: string, touchedPaths: readonly string[]): boolean {
  return touchedPaths.some((path) => path === itemPrefix || path.startsWith(`${itemPrefix}.`))
}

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
    touchedFields,
  } = session
  const touchedPaths = React.useMemo(() => flattenTouchedPaths(touchedFields), [touchedFields])
  const revealedPaths = validationSessionRevealedPaths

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
      return isItemPrefixTouched(itemPrefix, touchedPaths)
    },
    [sessionExpanded, touchedPaths],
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
    touchedPaths,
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
