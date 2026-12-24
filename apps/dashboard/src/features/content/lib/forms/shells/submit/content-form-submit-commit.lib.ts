import type { ContentValidationIntent } from '@rpg/contracts'
import { getApiValidationIssues } from '@rpg/contracts'
import type React from 'react'
import type { FieldValues, UseFormReturn } from 'react-hook-form'
import type { ZodType } from 'zod'
import {
  FORM_ACTION_SUPERSEDED_STAGE_ID,
  type FormActionAttempt,
  type FormIssue,
  type FormItem,
  type FormSubmitHandler,
  type FormUiContextValue,
  type FormValidationProducerSession,
  type FormValidationProducerSlot,
} from '@rpg/ui/form'

import { CONTENT_FORM_VALIDATION_OPERATION_MESSAGE } from '../../validation/normalize-content-form-issues.lib'
import {
  CONTENT_FORM_COMMIT_STAGE_FORM,
  runContentFormCommitPipeline,
} from './pipeline/content-form-commit-pipeline.lib'
import type { ContentPreparedWrite } from './pipeline/content-prepared-write.types'
import {
  applyCanonicalFormIssuesToRhf,
  ingestContentFormValidationIssues,
} from '../../validation/ingest-content-form-validation.lib'
import type { ContentFormInvalidPresentation } from './content-form-submit-types.lib'
import {
  presentContentFormInvalidSubmit,
  presentPersistValidationFailure,
} from './content-form-submit-presentation.lib'

export type ContentFormCommitRunInput<TValues extends FieldValues> = {
  values: TValues
  form: UseFormReturn<TValues>
  publishSchema: ZodType<TValues>
  writeSchema?: ZodType<unknown>
  resolverFields: FormItem[]
  producerSlot: FormValidationProducerSlot
  commitValidationIntent: ContentValidationIntent
  prepareCommitValues?: (values: TValues) => TValues
  prepareWrite?: (values: TValues, form: UseFormReturn<TValues>) => ContentPreparedWrite<unknown>
  attempt: FormActionAttempt
  readCurrent: () => FormActionAttempt
  invalidPresentation?: ContentFormInvalidPresentation
  ui: Pick<
    FormUiContextValue,
    'markSubmitAttempted' | 'markPublishAttempted' | 'addValidationSessionExpandKeys'
  > | null
  producerSession: FormValidationProducerSession
  persist: FormSubmitHandler<TValues>
  persistSupersededRef?: React.MutableRefObject<boolean>
}

export type ContentFormCommitRunResult =
  | { kind: 'success'; session: FormValidationProducerSession }
  | { kind: 'validation-blocked'; session: FormValidationProducerSession }
  | { kind: 'operation-blocked'; session: FormValidationProducerSession; message: string }
  | { kind: 'superseded'; session: FormValidationProducerSession }
  | { kind: 'persist-failed'; session: FormValidationProducerSession; error: unknown }

export async function runContentFormCommitAttempt<TValues extends FieldValues>(
  input: ContentFormCommitRunInput<TValues>,
): Promise<ContentFormCommitRunResult> {
  const { attempt, readCurrent } = input
  const { stamp } = attempt
  const isCurrent = () => {
    const current = readCurrent()
    return current.stamp === attempt.stamp && current.attemptId === attempt.attemptId
  }

  const authoringSnapshot = {
    ...(typeof input.values === 'object' && input.values !== null ? input.values : {}),
    ...input.form.getValues(),
  } as TValues

  const pipeline = await runContentFormCommitPipeline(
    { values: authoringSnapshot, form: input.form },
    {
      attempt,
      readCurrent,
      formSchema: input.publishSchema,
      writeSchema: input.writeSchema,
      resolverFields: input.resolverFields,
      producerSlot: input.producerSlot,
      prepareCommitValues: input.prepareCommitValues,
      prepareWrite: input.prepareWrite,
    },
  )

  if (pipeline.kind === 'blocked') {
    if (pipeline.stageId === FORM_ACTION_SUPERSEDED_STAGE_ID) {
      return { kind: 'superseded', session: input.producerSession }
    }

    if (pipeline.message) {
      if (
        input.invalidPresentation &&
        pipeline.message === CONTENT_FORM_VALIDATION_OPERATION_MESSAGE
      ) {
        const session = applyCommitValidationBlocked(
          input,
          {
            stageId: pipeline.stageId,
            issues: [{ path: 'root', message: pipeline.message, severity: 'crossRow' }],
          },
          readCurrent,
        )
        return { kind: 'validation-blocked', session }
      }
      return {
        kind: 'operation-blocked',
        session: input.producerSession,
        message: pipeline.message,
      }
    }
    const session = applyCommitValidationBlocked(input, pipeline, readCurrent)
    return { kind: 'validation-blocked', session }
  }

  const commitValues = pipeline.prepared.payload as TValues

  try {
    await input.persist(commitValues, input.form)
    if (readCurrent().attemptId !== attempt.attemptId) {
      return { kind: 'superseded', session: input.producerSession }
    }
    if (input.persistSupersededRef?.current) {
      input.persistSupersededRef.current = false

      return { kind: 'superseded', session: input.producerSession }
    }
    const session = ingestContentFormValidationIssues(
      input.producerSession,
      input.producerSlot,
      stamp,
      [],
    )
    return { kind: 'success', session }
  } catch (error) {
    if (!isCurrent()) {
      if (readCurrent().attemptId !== attempt.attemptId) {
        return { kind: 'superseded', session: input.producerSession }
      }
      if (input.persistSupersededRef?.current) {
        input.persistSupersededRef.current = false

        return { kind: 'superseded', session: input.producerSession }
      }
      if (!getApiValidationIssues(error)?.length) {
        return { kind: 'superseded', session: input.producerSession }
      }
    }

    const session = presentPersistValidationFailure(
      input.form,
      error,
      input.invalidPresentation,
      input.ui,
      input.producerSession,
      stamp,
      pipeline.prepared.provenance ?? {},
      readCurrent,
    )
    return { kind: 'persist-failed', session, error }
  }
}

function applyCommitValidationBlocked<TValues extends FieldValues>(
  input: ContentFormCommitRunInput<TValues>,
  pipeline: { stageId: string; issues?: readonly FormIssue[] },
  readCurrent: () => FormActionAttempt,
): FormValidationProducerSession {
  if (input.commitValidationIntent === 'publish') {
    input.ui?.markPublishAttempted()
  }

  let session = input.producerSession
  // Only the form-evaluate stage belongs to the action slot; prepare and write-schema
  // failures are serialization-boundary results for this attempt.
  const slot =
    pipeline.stageId === CONTENT_FORM_COMMIT_STAGE_FORM ? input.producerSlot : 'serialization'

  const canonicalIssues = pipeline.issues ?? []
  if (canonicalIssues.length) {
    applyCanonicalFormIssuesToRhf(input.form, canonicalIssues)
    session = ingestContentFormValidationIssues(session, slot, readCurrent().stamp, canonicalIssues)
  }

  if (input.invalidPresentation) {
    presentContentFormInvalidSubmit(input.form, input.ui, input.invalidPresentation, {
      firstInvalidPath: canonicalIssues[0]?.path,
      canonicalIssues,
    })
  }

  return session
}
