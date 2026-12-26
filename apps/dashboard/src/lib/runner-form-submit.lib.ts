import React, { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { type FieldValues } from 'react-hook-form'
import { getApiValidationIssues } from '@rpg/contracts'
import { isApiError } from '@rpg/contracts/shared'
import type { ZodType } from 'zod'
import {
  cancelPendingInvalidSubmitFocus,
  createEmptyFormValidationProducerSession,
  useSubmitHandler,
  type FormIssue,
  type FormItem,
  type FormSubmitHandler,
  type FormValidationProducerSession,
  type FormValidationProducerSlot,
  type MapFormError,
} from '@rpg/ui/form'

import { runContentFormCommitAttempt } from '@/features/content/lib/forms/shells/submit/content-form-submit-commit.lib'
import type { ContentFormInvalidSubmitUi } from '@/features/content/lib/forms/shells/submit/content-form-submit-presentation.lib'
import {
  ContentFormSubmitSuperseded,
  ContentFormSubmitValidationFailed,
  ContentSaveOperationBlocked,
} from '@/features/content/lib/forms/shells/submit/content-form-submit-types.lib'
import {
  FormSubmitProducerBoundary,
  FormSubmitProducerStampBridge,
  type FormSubmitStampWatchRefs,
} from '@/features/content/lib/forms/shells/submit/form-submit-producer-boundary.client'
import {
  ingestContentFormValidationIssues,
  realignFormValidationProducerSessionStamps,
} from '@/features/content/lib/forms/validation/ingest-content-form-validation.lib'

const EMPTY_RESOLVER_FIELDS: FormItem[] = []

export type RunnerFormInvalidPresentation = {
  resolverFields: FormItem[]
  formId: string
  resolveViewForPath?: (path: string) => string | undefined
  activateView?: (viewId: string) => void
}

export type UseRunnerFormSubmitOptions<TValues extends FieldValues> = {
  schema: ZodType<TValues>
  resolverFields?: FormItem[]
  invalidPresentation?: RunnerFormInvalidPresentation
  fallbackMessage: string
  mapError?: MapFormError
  producerSlot?: FormValidationProducerSlot
  prepareCommitValues?: (values: TValues) => TValues
  persist: FormSubmitHandler<TValues>
  formId?: string
  mountProducerChrome?: boolean
}

export type UseRunnerFormSubmitResult<TValues extends FieldValues> = {
  onSubmit: FormSubmitHandler<TValues>
  formError: string | undefined
  ProducerStampBridge: () => React.ReactNode
  ProducerBoundary: React.ComponentType<{ children: React.ReactNode }>
}

/**
 * Tabbed and flat dashboard forms outside ContentFormDef: evaluate once, run the shared
 * commit runner, and publish canonical issues through the producer session.
 */
export function useRunnerFormSubmit<TValues extends FieldValues>(
  options: UseRunnerFormSubmitOptions<TValues>,
): UseRunnerFormSubmitResult<TValues> {
  const {
    schema,
    resolverFields = EMPTY_RESOLVER_FIELDS,
    invalidPresentation,
    fallbackMessage,
    mapError,
    producerSlot = 'draft-action',
    prepareCommitValues,
    persist,
    formId = 'form',
    mountProducerChrome = true,
  } = options

  const attemptCounterRef = useRef(0)
  const stampRef = useRef(0)
  const stampWatchLeasesRef = useRef(0)
  const stampWatchCleanupRef = useRef<(() => void) | null>(null)
  const persistingRef = useRef(0)
  const persistValuesSnapshotRef = useRef<string | null>(null)
  const persistSupersededRef = useRef(false)
  const commitPipelineActiveRef = useRef(false)
  const commitPipelineValuesSnapshotRef = useRef<Record<string, unknown> | null>(null)
  const uiRef = useRef<ContentFormInvalidSubmitUi | null>(null)

  const [producerSession, setProducerSession] = useState<FormValidationProducerSession>(() =>
    createEmptyFormValidationProducerSession(),
  )
  const [snapshotStamp, setSnapshotStamp] = useState(0)

  const interactiveResolverFields = useMemo(
    () => invalidPresentation?.resolverFields ?? resolverFields,
    [invalidPresentation?.resolverFields, resolverFields],
  )

  const { onSubmit, formError } = useSubmitHandler<TValues>({
    fallbackMessage,
    mapError: (error) => {
      if (error instanceof ContentSaveOperationBlocked) return error.message
      if (
        error instanceof ContentFormSubmitValidationFailed ||
        error instanceof ContentFormSubmitSuperseded
      ) {
        return null
      }
      const mapped = mapError?.(error)
      if (mapped !== undefined) return mapped
      if (isApiError(error) && getApiValidationIssues(error)?.length) {
        return null
      }
      return isApiError(error) ? error.message : fallbackMessage
    },
    submit: async (values, form) => {
      cancelPendingInvalidSubmitFocus()
      const attemptId = ++attemptCounterRef.current
      const attempt = { stamp: stampRef.current, attemptId }
      const readCurrent = () => ({
        stamp: stampRef.current,
        attemptId: attemptCounterRef.current,
      })
      const isCurrent = () => {
        const current = readCurrent()
        return current.stamp === attempt.stamp && current.attemptId === attempt.attemptId
      }

      const presentation = invalidPresentation ?? {
        resolverFields,
        formId,
      }

      commitPipelineActiveRef.current = true
      commitPipelineValuesSnapshotRef.current = { ...values, ...form.getValues() }
      let result: Awaited<ReturnType<typeof runContentFormCommitAttempt<TValues>>>
      try {
        result = await runContentFormCommitAttempt({
          values,
          form,
          publishSchema: schema,
          resolverFields: presentation.resolverFields,
          producerSlot,
          commitValidationIntent: 'draft',
          prepareCommitValues,
          attempt,
          readCurrent,
          invalidPresentation: presentation,
          ui: uiRef.current,
          producerSession,
          persistSupersededRef,
          persist: async (wireValues, persistForm) => {
            commitPipelineActiveRef.current = false
            commitPipelineValuesSnapshotRef.current = null
            persistingRef.current += 1
            persistSupersededRef.current = false
            persistValuesSnapshotRef.current = JSON.stringify(persistForm.getValues())
            try {
              await persist(wireValues, persistForm)
            } finally {
              persistingRef.current -= 1
              persistValuesSnapshotRef.current = null
            }
          },
        })
      } finally {
        commitPipelineActiveRef.current = false
        commitPipelineValuesSnapshotRef.current = null
      }

      if (result.kind === 'superseded') throw new ContentFormSubmitSuperseded()
      setProducerSession(
        realignFormValidationProducerSessionStamps(result.session, stampRef.current),
      )
      if (result.kind === 'operation-blocked') throw new ContentSaveOperationBlocked(result.message)
      if (result.kind === 'validation-blocked') {
        throw new ContentFormSubmitValidationFailed()
      }
      if (result.kind === 'persist-failed') {
        if (!isCurrent()) throw new ContentFormSubmitSuperseded()
        throw result.error
      }
    },
  })

  const replaceSlot = useCallback(
    (slot: FormValidationProducerSlot, issues: readonly FormIssue[]) => {
      setProducerSession((prev) =>
        ingestContentFormValidationIssues(prev, slot, stampRef.current, issues),
      )
    },
    [],
  )

  const stampWatchRefs = useRef<FormSubmitStampWatchRefs>({
    stampRef,
    stampWatchLeasesRef,
    stampWatchCleanupRef,
    persistingRef,
    persistValuesSnapshotRef,
    persistSupersededRef,
    commitPipelineActiveRef,
    commitPipelineValuesSnapshotRef,
    uiRef,
    setSnapshotStamp,
  })
  useLayoutEffect(() => {
    stampWatchRefs.current.setSnapshotStamp = setSnapshotStamp
  })

  const producerBoundaryPropsRef = useRef({
    mountProducerChrome,
    producerSession,
    snapshotStamp,
    replaceSlot,
    interactiveResolverFields,
    stampWatchRefsRef: stampWatchRefs,
  })
  // Keep stable ProducerBoundary identity while refreshing props each render.
  // eslint-disable-next-line react-hooks/refs -- intentional render-time ref sync (mirrors useContentFormSubmit)
  producerBoundaryPropsRef.current = {
    mountProducerChrome,
    producerSession,
    snapshotStamp,
    replaceSlot,
    interactiveResolverFields,
    stampWatchRefsRef: stampWatchRefs,
  }

  const ProducerStampBridge = useCallback(
    () => React.createElement(FormSubmitProducerStampBridge, producerBoundaryPropsRef.current),
    [],
  )

  const ProducerBoundary = useCallback(
    ({ children }: { children: React.ReactNode }) =>
      React.createElement(FormSubmitProducerBoundary, {
        ...producerBoundaryPropsRef.current,
        children,
      }),
    [],
  )

  return { onSubmit, formError, ProducerBoundary, ProducerStampBridge }
}
