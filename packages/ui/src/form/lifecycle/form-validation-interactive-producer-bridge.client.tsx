'use client'

import { useLayoutEffect, useRef } from 'react'
import { useFormContext, useFormState } from 'react-hook-form'

import { useFormUiContext } from '../context/form-ui.context'
import {
  issuePresentationMergeKey,
  mergePresentationIssues,
} from '../errors/merge-presentation-issues.lib'
import { prepareFormIssues } from '../errors/resolve-invalid-submit-navigation'
import type { FormItem } from '../field-config'
import { useFormValidationProducerContext } from './form-validation-producer-context.client'
import {
  collectCurrentFormValidationProducerIssues,
  readFormValidationProducerSlotIssues,
} from './form-validation-producer-session.lib'

/**
 * Publishes the interactive producer slot after explicit submit or publish interaction.
 * Quiet validity and publish-readiness paths do not set attempt flags, so they stay out.
 */
export function FormValidationInteractiveProducerBridge({ fields }: { fields: FormItem[] }) {
  const producer = useFormValidationProducerContext()
  const { hasAttemptedSubmit, hasAttemptedPublish, invalidSubmitCanonicalIssues } =
    useFormUiContext()
  const { errors } = useFormState()
  const { getValues } = useFormContext()
  const replaceSlotRef = useRef(producer?.replaceSlot)
  useLayoutEffect(() => {
    replaceSlotRef.current = producer?.replaceSlot
  })

  const publishedSignatureRef = useRef<string | null>(null)

  useLayoutEffect(() => {
    const replaceSlot = replaceSlotRef.current
    if (!replaceSlot || !producer) return
    if (!hasAttemptedSubmit && !hasAttemptedPublish) return
    const formValues = getValues() as Record<string, unknown>
    const incomingIssues =
      invalidSubmitCanonicalIssues.length > 0
        ? invalidSubmitCanonicalIssues
        : prepareFormIssues(errors, fields, formValues)
    const stampedProducerIssues = collectCurrentFormValidationProducerIssues(
      producer.session,
      producer.stamp,
    )
    const existingInteractive = readFormValidationProducerSlotIssues(
      producer.session,
      'interactive',
    )
    const interactiveStamp = producer.session.slots.interactive?.stamp
    const interactiveAtStamp = interactiveStamp === producer.stamp ? existingInteractive : []
    const priorFromOtherSlots = stampedProducerIssues.filter(
      (issue) =>
        !interactiveAtStamp.some(
          (prior) => issuePresentationMergeKey(prior) === issuePresentationMergeKey(issue),
        ),
    )
    const priorAtStamp = mergePresentationIssues(interactiveAtStamp, priorFromOtherSlots)
    const issues = mergePresentationIssues(priorAtStamp, incomingIssues)
    if (issues.length === 0) return
    const signature = issues.map((issue) => `${issue.path}\0${issue.message}`).join('\n')
    if (signature === publishedSignatureRef.current) return
    publishedSignatureRef.current = signature
    replaceSlot('interactive', issues)
  }, [
    errors,
    fields,
    getValues,
    hasAttemptedPublish,
    hasAttemptedSubmit,
    invalidSubmitCanonicalIssues,
    producer?.session,
    producer?.stamp,
  ])

  return null
}
