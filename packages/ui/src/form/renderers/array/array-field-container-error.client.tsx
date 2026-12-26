'use client'

import { useFormState, useWatch } from 'react-hook-form'

import { FieldErrorText, type FieldSize } from '../../../components/field/anatomy/field.client'
import {
  resolveErrorPlacement,
  useFieldErrorPresentation,
} from '../../context/array-item-presentation.context'
import type { FormIssue } from '../../errors/form-issue.types'
import { collectArraySections, resolveSectionFieldOrder } from '../../errors/resolve-field-order'
import { isPresentationSessionExpanded } from '../../errors/resolve-field-error-presentation.lib'
import {
  resolveFieldErrorMessage,
  resolveNestedFieldErrorMessage,
} from '../../errors/resolve-field-error-message'
import { pathOwnsIssue } from '../../errors/resolve-tab-validation-state'
import { useFormValidationPresentation } from '../../hooks/use-form-validation-presentation.client'
import { fieldIssueHasRenderableControl } from './item/issues/array-item-field-issue-inline.lib'

export interface ArrayFieldContainerErrorProps {
  fullName: string
  errorId: string
  size?: FieldSize
}

function nestedFieldIssuesUnderArray(fullName: string, issues: readonly FormIssue[]): FormIssue[] {
  return issues.filter(
    (issue) =>
      issue.path !== fullName &&
      pathOwnsIssue(fullName, issue.path) &&
      issue.severity === 'field' &&
      issue.claim?.kind !== 'row',
  )
}

function resolveItemPrefixForNestedIssue(fullName: string, issue: FormIssue): string | undefined {
  if (issue.itemPrefix) return issue.itemPrefix
  const presentationPath = issue.presentationPath ?? issue.path
  if (!presentationPath.startsWith(`${fullName}.`)) return undefined
  const suffix = presentationPath.slice(fullName.length + 1)
  const indexSegment = suffix.split('.')[0]
  if (!indexSegment) return undefined
  return `${fullName}.${indexSegment}`
}

function resolveItemIndexForPrefix(fullName: string, itemPrefix: string): number | undefined {
  if (!itemPrefix.startsWith(`${fullName}.`)) return undefined
  const indexSegment = itemPrefix.slice(fullName.length + 1).split('.')[0]
  const index = Number(indexSegment)
  return Number.isInteger(index) ? index : undefined
}

function resolveNestedArrayPresentationMessage(options: {
  fullName: string
  issues: readonly FormIssue[]
  inactivePaths: ReadonlySet<string>
  arraySections: ReturnType<typeof collectArraySections>
  usesProducerSession: boolean
}): string | undefined {
  const nested = nestedFieldIssuesUnderArray(options.fullName, options.issues)
  if (nested.length === 0) return undefined

  const section = options.arraySections.find((entry) => entry.fullName === options.fullName)
  const itemVariant = section?.config.item?.variant
  const variant: 'compact' | 'detailed' = itemVariant === 'compact' ? 'compact' : 'detailed'
  const errorPlacement = section?.config.errorPlacement

  const issuesNeedingContainerFallback = nested.filter((issue) => {
    const itemPrefix = resolveItemPrefixForNestedIssue(options.fullName, issue)
    if (!itemPrefix) return true
    const itemIndex = issue.itemIndex ?? resolveItemIndexForPrefix(options.fullName, itemPrefix)
    const fieldOrder = resolveSectionFieldOrder(section, itemIndex)
    const hasRenderableControl = fieldIssueHasRenderableControl(issue, {
      itemPrefix,
      fieldOrder,
      inactivePaths: options.inactivePaths,
    })
    if (!hasRenderableControl) return true
    if (variant === 'compact') return false
    if (resolveErrorPlacement(errorPlacement, variant, false)) return false
    if (!options.usesProducerSession) return false
    return issue.claim?.kind === 'field' || issue.claim?.kind === 'slot'
  })
  if (issuesNeedingContainerFallback.length === 0) return undefined

  const primary = issuesNeedingContainerFallback[0]
  if (!primary) return undefined
  const message = resolveFieldErrorMessage(primary.message)
  return message && message.length > 0 ? message : undefined
}

/** Container-level array validation message — separate from the neutral empty-state panel. */
export function ArrayFieldContainerError({
  fullName,
  errorId,
  size = 'sm',
}: ArrayFieldContainerErrorProps) {
  const { errors } = useFormState()
  const rhfMessage = resolveNestedFieldErrorMessage(errors, fullName)
  const validation = useFormValidationPresentation()
  const formValues = (useWatch() ?? {}) as Record<string, unknown>
  const arraySections = collectArraySections(validation.fields, formValues)
  const { error } = useFieldErrorPresentation(rhfMessage, fullName)
  const sessionExpanded = isPresentationSessionExpanded({
    validationPresentation: validation.validationPresentation,
    hasAttemptedSubmit: validation.hasAttemptedSubmit,
    hasAttemptedPublish: validation.hasAttemptedPublish,
    publishPresentationEnabled: validation.publishPresentationEnabled,
  })
  const nestedMessage =
    sessionExpanded && !error
      ? resolveNestedArrayPresentationMessage({
          fullName,
          issues: validation.issues,
          inactivePaths: validation.inactivePaths,
          arraySections,
          usesProducerSession: validation.usesProducerSession,
        })
      : undefined
  const visibleError = error ?? nestedMessage
  if (!visibleError) return null

  return (
    <FieldErrorText id={errorId} size={size}>
      {visibleError}
    </FieldErrorText>
  )
}
