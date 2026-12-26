'use client'

import * as React from 'react'
import { useFormState, useWatch } from 'react-hook-form'

import { useFormUiContext } from '../context/form-ui.context'
import { useFormValidationProducerContext } from '../lifecycle/form-validation-producer-context.client'
import { mergePresentationIssues } from '../errors/merge-presentation-issues.lib'
import { projectFormValidationProducerIssues } from '../lifecycle/form-validation-producer-session.lib'
import type { FormItem } from '../field-config'
import type { FormIssue } from '../errors/form-issue.types'
import { prepareFormIssues } from '../errors/resolve-invalid-submit-navigation'
import {
  collectInactiveFieldPaths,
  filterIssuesForPresentation,
} from '../errors/resolve-field-error-presentation.lib'

function producerOwnedPresentationPaths(issues: readonly FormIssue[]): ReadonlySet<string> {
  const owned = new Set<string>()
  for (const issue of issues) {
    const claim = issue.claim
    if (claim?.kind === 'field' || claim?.kind === 'slot') {
      owned.add(claim.target)
    }
  }
  return owned
}

function mergeProducerProjectedWithRhf(
  projected: readonly FormIssue[],
  rhfIssues: readonly FormIssue[],
): FormIssue[] {
  const producerOwnedPaths = producerOwnedPresentationPaths(projected)
  if (producerOwnedPaths.size === 0) {
    return mergePresentationIssues(projected, rhfIssues)
  }
  const supplementalRhf = rhfIssues.filter((issue) => {
    const owner = issue.claim?.target ?? issue.presentationPath ?? issue.path
    return !producerOwnedPaths.has(owner)
  })
  return mergePresentationIssues(projected, supplementalRhf)
}

function resolveSessionPresentationIssues(input: {
  producerMounted: boolean
  producerIssues: FormIssue[] | null
  rhfIssues: FormIssue[]
  publishPresentationIssues: readonly FormIssue[]
  invalidSubmitCanonicalIssues: readonly FormIssue[]
  publishPresentationEnabled: boolean
  hasAttemptedSubmit: boolean
  hasAttemptedPublish: boolean
}): FormIssue[] {
  const {
    producerMounted,
    producerIssues,
    rhfIssues,
    publishPresentationIssues,
    invalidSubmitCanonicalIssues,
    publishPresentationEnabled,
    hasAttemptedSubmit,
    hasAttemptedPublish,
  } = input

  const adoptPublishOverlayIssues =
    !producerMounted &&
    publishPresentationEnabled &&
    hasAttemptedPublish &&
    publishPresentationIssues.length > 0
  if (adoptPublishOverlayIssues) {
    return hasAttemptedSubmit && rhfIssues.length > 0
      ? mergePresentationIssues(publishPresentationIssues, rhfIssues)
      : [...publishPresentationIssues]
  }

  if (producerMounted) {
    const projected = mergePresentationIssues(producerIssues ?? [], invalidSubmitCanonicalIssues)
    if (hasAttemptedPublish || hasAttemptedSubmit) {
      const merged = mergeProducerProjectedWithRhf(projected, rhfIssues)
      if (merged.length > 0) return merged
    }
    if (projected.length > 0) return projected
    return rhfIssues
  }

  return rhfIssues
}

/** Canonical presentation list: producer session when mounted, otherwise routed RHF errors. */
export function useFormValidationSessionProjection(fieldsOverride?: FormItem[]) {
  const {
    fields: contextFields,
    hasAttemptedSubmit,
    hasAttemptedPublish,
    publishPresentationIssues,
    invalidSubmitCanonicalIssues,
    publishPresentationEnabled,
    validationPresentation,
  } = useFormUiContext()
  const fields = fieldsOverride ?? contextFields
  const formValues = (useWatch() ?? {}) as Record<string, unknown>
  const producer = useFormValidationProducerContext()
  const { errors, touchedFields } = useFormState()

  const producerIssues = React.useMemo(() => {
    if (!producer) return null
    return projectFormValidationProducerIssues(producer.session, producer.stamp, fields, formValues)
  }, [fields, formValues, producer])

  const rhfIssues = React.useMemo(
    () => prepareFormIssues(errors, fields, formValues),
    [errors, fields, formValues],
  )

  const rawIssues = React.useMemo(
    () =>
      resolveSessionPresentationIssues({
        producerMounted: producer !== null,
        producerIssues,
        rhfIssues,
        publishPresentationIssues,
        invalidSubmitCanonicalIssues,
        publishPresentationEnabled,
        hasAttemptedSubmit,
        hasAttemptedPublish,
      }),
    [
      hasAttemptedPublish,
      hasAttemptedSubmit,
      invalidSubmitCanonicalIssues,
      producer,
      producerIssues,
      publishPresentationEnabled,
      publishPresentationIssues,
      rhfIssues,
    ],
  )

  const inactivePaths = React.useMemo(
    () => collectInactiveFieldPaths(fields, formValues),
    [fields, formValues],
  )

  const issues = React.useMemo(
    () => filterIssuesForPresentation(rawIssues, inactivePaths),
    [inactivePaths, rawIssues],
  )

  return {
    fields,
    issues,
    inactivePaths,
    hasAttemptedSubmit,
    hasAttemptedPublish,
    publishPresentationEnabled,
    validationPresentation,
    usesProducerSession: producer !== null,
    touchedFields,
  }
}
