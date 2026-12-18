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
import {
  probeFormSaveLifecycleBegin,
  probeFormSaveLifecycleOutcome,
  probeFormSaveLifecyclePersistFailure,
  probeFormSaveLifecyclePinAttempt,
  probeFormSaveLifecycleStage,
  probeFormSaveLifecycleUnpinAttempt,
} from '../../save-diagnostics/form-save-lifecycle-probe.lib'
import { probeFormSaveLifecyclePersistSupersededMutation } from '../../save-diagnostics/form-save-lifecycle-persist-window-probe.lib'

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

  const lifecycleAttemptId = probeFormSaveLifecycleBegin({
    validationIntent: input.commitValidationIntent,
    submittedDocument: authoringSnapshot,
  })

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
      probeFormSaveLifecycleStage('superseded-context', {
        attempt,
        current: readCurrent(),
        persistSuperseded: input.persistSupersededRef?.current ?? false,
      })
      probeFormSaveLifecycleOutcome('no-op-superseded')
      return { kind: 'superseded', session: input.producerSession }
    }
    probeFormSaveLifecycleOutcome('validation-rejection')
    const session = applyCommitValidationBlocked(input, pipeline, stamp, readCurrent)
    return { kind: 'validation-blocked', session }
  }

  probeFormSaveLifecycleStage('evaluated-wire-input', {
    payload: pipeline.prepared.payload,
    provenance: pipeline.prepared.provenance ?? {},
  })

  const commitValues = pipeline.prepared.payload as TValues

  try {
    probeFormSaveLifecyclePinAttempt(lifecycleAttemptId)
    try {
      await input.persist(commitValues, input.form)
    } finally {
      probeFormSaveLifecycleUnpinAttempt()
    }
    if (readCurrent().attemptId !== attempt.attemptId) {
      probeFormSaveLifecycleStage('superseded-context', {
        phase: 'post-persist-commit',
        reason: 'attempt-id',
        attempt,
        current: readCurrent(),
      })
      probeFormSaveLifecycleOutcome('no-op-superseded')
      return { kind: 'superseded', session: input.producerSession }
    }
    if (input.persistSupersededRef?.current) {
      const before = input.persistSupersededRef.current
      input.persistSupersededRef.current = false
      probeFormSaveLifecyclePersistSupersededMutation({
        mutation: 'set-false',
        provenance: 'runContentFormCommitAttempt:post-persist-mid-persist-edit',
        lifecycleStage: 'commit',
        stamp: readCurrent().stamp,
        persistingRef: -1,
        commitPipelineActive: false,
        persistSupersededBefore: before,
        attempt,
        form: input.form,
      })
      probeFormSaveLifecycleStage('superseded-context', {
        phase: 'post-persist-commit',
        reason: 'mid-persist-edit',
        attempt,
        current: readCurrent(),
      })
      probeFormSaveLifecycleOutcome('no-op-superseded')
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
        probeFormSaveLifecycleOutcome('no-op-superseded')
        return { kind: 'superseded', session: input.producerSession }
      }
      if (input.persistSupersededRef?.current) {
        const before = input.persistSupersededRef.current
        input.persistSupersededRef.current = false
        probeFormSaveLifecyclePersistSupersededMutation({
          mutation: 'set-false',
          provenance: 'runContentFormCommitAttempt:catch-mid-persist-edit',
          lifecycleStage: 'commit',
          stamp: readCurrent().stamp,
          persistingRef: -1,
          commitPipelineActive: false,
          persistSupersededBefore: before,
          attempt,
          form: input.form,
        })
        probeFormSaveLifecycleOutcome('no-op-superseded')
        return { kind: 'superseded', session: input.producerSession }
      }
      if (!getApiValidationIssues(error)?.length) {
        probeFormSaveLifecycleOutcome('no-op-superseded')
        return { kind: 'superseded', session: input.producerSession }
      }
    }
    probeFormSaveLifecyclePersistFailure(error)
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
  pipeline: { stageId: string; issues?: readonly FormIssue[]; message?: string },
  _stamp: number,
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

  let canonicalIssues: readonly FormIssue[] = []

  if (pipeline.issues?.length) {
    canonicalIssues = pipeline.issues
    applyCanonicalFormIssuesToRhf(input.form, pipeline.issues)
    session = ingestContentFormValidationIssues(session, slot, readCurrent().stamp, pipeline.issues)
  } else if (pipeline.message) {
    canonicalIssues = [
      {
        path: '',
        message: pipeline.message,
        severity: 'crossRow' as const,
      },
    ]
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
