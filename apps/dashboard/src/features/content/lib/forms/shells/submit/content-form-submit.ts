import React, { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { type FieldValues } from 'react-hook-form'
import { getApiValidationIssues } from '@rpg/contracts'
import { isApiError } from '@rpg/contracts/shared'
import {
  cancelPendingInvalidSubmitFocus,
  createEmptyFormValidationProducerSession,
  isFormValidationProducerSlotStale,
  useSubmitHandler,
  type FormIssue,
  type FormItem,
  type FormUiContextValue,
  type FormValidationProducerSession,
  type FormValidationProducerSlot,
  type UseSubmitHandlerResult,
} from '@rpg/ui/form'

import { resolveContentFormSchema, resolveContentPublishSchema } from '../edit/content-edit-load'
import {
  ingestContentFormValidationIssues,
  realignFormValidationProducerSessionStamps,
} from '../../validation/ingest-content-form-validation.lib'
import {
  bumpContentFormSubmitAttemptScope,
  readContentFormSubmitAttemptScope,
} from './content-form-submit-attempt-scope.lib'
import { createContentFormPersistAttemptAuthority } from './content-form-persist-attempt-authority.lib'
import { endContentFormPersistAcknowledgedResetEpoch } from './content-form-persist-baseline-reset.lib'
import { runContentFormCommitAttempt } from './content-form-submit-commit.lib'
import {
  FormSubmitProducerBoundary,
  FormSubmitProducerStampBridge,
  type FormSubmitStampWatchRefs,
} from './form-submit-producer-boundary.client'
import {
  ContentFormSubmitSuperseded,
  ContentFormSubmitValidationFailed,
  type UseContentFormSubmitOptions,
} from './content-form-submit-types.lib'
import {
  probeFormSaveLifecyclePersistSupersededMutation,
  probeFormSaveLifecyclePersistWindowTransition,
} from '../../save-diagnostics/form-save-lifecycle-persist-window-probe.lib'

const EMPTY_RESOLVER_FIELDS: FormItem[] = []

export {
  ContentFormSubmitSuperseded,
  ContentFormSubmitValidationFailed,
  type ContentFormInvalidPresentation,
  type UseContentFormSubmitOptions,
} from './content-form-submit-types.lib'
export { presentContentFormInvalidSubmit } from './content-form-submit-presentation.lib'
export {
  useContentFormSubmitProducerBinding,
  type ContentFormSubmitProducerBinding,
} from './content-form-submit-producer-binding.client'

export type UseContentFormSubmitResult<TValues extends FieldValues> =
  UseSubmitHandlerResult<TValues> & {
    /** Stamp watch only — use when a second submit hook shares one form boundary. */
    ProducerStampBridge: () => React.ReactNode
    /** Wraps field chrome so presentation reads the producer session. */
    ProducerBoundary: React.ComponentType<{ children: React.ReactNode }>
  }

export function useContentFormSubmit<TValues extends FieldValues>(
  options: UseContentFormSubmitOptions<TValues>,
): UseContentFormSubmitResult<TValues> {
  const {
    def,
    ctx,
    commitValidationIntent = 'publish',
    fallbackMessage,
    mapError,
    invalidPresentation,
    prepareCommitValues,
    writeSchema,
    prepareWrite,
    persist,
    producerBinding,
    mountProducerChrome = true,
    attemptScopeKey,
  } = options

  const attemptCounterRef = useRef(0)
  const internalStampRef = useRef(0)
  const stampWatchLeasesRef = useRef(0)
  const stampWatchCleanupRef = useRef<(() => void) | null>(null)
  const internalPersistingRef = useRef(0)
  const persistValuesSnapshotRef = useRef<string | null>(null)
  const persistSupersededRef = useRef(false)
  const commitPipelineActiveRef = useRef(false)
  const commitPipelineValuesSnapshotRef = useRef<Record<string, unknown> | null>(null)
  const internalUiRef = useRef<Pick<
    FormUiContextValue,
    'markSubmitAttempted' | 'markPublishAttempted' | 'addValidationSessionExpandKeys'
  > | null>(null)

  const stampRef = producerBinding?.stampRef ?? internalStampRef
  const persistingRef = producerBinding?.persistingRef ?? internalPersistingRef
  const uiRef = producerBinding?.uiRef ?? internalUiRef

  const [ownedSession, setOwnedSession] = useState<FormValidationProducerSession>(() =>
    createEmptyFormValidationProducerSession(),
  )
  const [ownedSnapshotStamp, setOwnedSnapshotStamp] = useState(0)

  const producerSession = producerBinding?.producerSession ?? ownedSession
  const setProducerSession = producerBinding?.setProducerSession ?? setOwnedSession
  const snapshotStamp = producerBinding?.snapshotStamp ?? ownedSnapshotStamp
  const setSnapshotStamp = producerBinding?.setSnapshotStamp ?? setOwnedSnapshotStamp

  const publishSchema =
    commitValidationIntent === 'publish'
      ? resolveContentPublishSchema(def, ctx)
      : resolveContentFormSchema(def, ctx, commitValidationIntent)

  const producerSlot =
    commitValidationIntent === 'publish' ? ('publish-action' as const) : ('draft-action' as const)

  const interactiveResolverFields = useMemo(
    () => invalidPresentation?.resolverFields ?? EMPTY_RESOLVER_FIELDS,
    [invalidPresentation?.resolverFields],
  )

  const { onSubmit, formError } = useSubmitHandler<TValues>({
    fallbackMessage,
    mapError: (error) => {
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
      // Server-authored API copy is safe when there are no field issues; any other throw is not author copy.
      return isApiError(error) ? error.message : fallbackMessage
    },
    submit: async (values, form) => {
      cancelPendingInvalidSubmitFocus()
      // Captured synchronously, before the first await.
      const attemptId = attemptScopeKey
        ? bumpContentFormSubmitAttemptScope(attemptScopeKey)
        : ++attemptCounterRef.current
      attemptCounterRef.current = attemptId
      const attempt = { stamp: stampRef.current, attemptId }
      const readCurrent = () => ({
        stamp: stampRef.current,
        attemptId: readContentFormSubmitAttemptScope(attemptScopeKey) ?? attemptCounterRef.current,
      })
      const isCurrent = () => {
        const current = readCurrent()
        return current.stamp === attempt.stamp && current.attemptId === attempt.attemptId
      }
      const isPersistBaselineAuthoritative = createContentFormPersistAttemptAuthority(
        attempt,
        readCurrent,
        persistSupersededRef,
      )
      const authoringSnapshot = {
        ...(typeof values === 'object' && values !== null ? values : {}),
        ...form.getValues(),
      }
      commitPipelineActiveRef.current = true
      commitPipelineValuesSnapshotRef.current = authoringSnapshot as Record<string, unknown>
      probeFormSaveLifecyclePersistWindowTransition({
        transition: 'commit-pipeline-enter',
        provenance: 'useContentFormSubmit:submit',
        persistingRef: persistingRef.current,
        persistSuperseded: persistSupersededRef.current,
        stamp: stampRef.current,
      })
      let result: Awaited<ReturnType<typeof runContentFormCommitAttempt<TValues>>>
      try {
        result = await runContentFormCommitAttempt({
          values,
          form,
          publishSchema,
          writeSchema,
          resolverFields: invalidPresentation?.resolverFields ?? [],
          producerSlot,
          commitValidationIntent,
          prepareCommitValues,
          prepareWrite,
          attempt,
          readCurrent,
          invalidPresentation,
          ui: uiRef.current,
          producerSession,
          persistSupersededRef,
          persist: async (wireValues, persistForm) => {
            commitPipelineActiveRef.current = false
            commitPipelineValuesSnapshotRef.current = null
            probeFormSaveLifecyclePersistWindowTransition({
              transition: 'commit-pipeline-exit',
              provenance: 'useContentFormSubmit:persist-callback-entry',
              persistingRef: persistingRef.current,
              persistSuperseded: persistSupersededRef.current,
              stamp: stampRef.current,
            })
            if (persistingRef.current === 0) {
              const before = persistSupersededRef.current
              persistSupersededRef.current = false
              probeFormSaveLifecyclePersistSupersededMutation({
                mutation: 'set-false',
                provenance: 'useContentFormSubmit:persist-entry-clear-superseded',
                lifecycleStage: 'persist',
                stamp: stampRef.current,
                persistingRef: persistingRef.current,
                commitPipelineActive: false,
                persistSupersededBefore: before,
                attempt,
                form: persistForm,
              })
            }
            persistingRef.current += 1
            probeFormSaveLifecyclePersistWindowTransition({
              transition: 'persisting-enter',
              provenance: 'useContentFormSubmit:persist-callback',
              persistingRef: persistingRef.current,
              persistSuperseded: persistSupersededRef.current,
              stamp: stampRef.current,
            })
            persistValuesSnapshotRef.current = JSON.stringify(persistForm.getValues())
            const persistMeta = { isAttemptCurrent: isPersistBaselineAuthoritative }
            try {
              await persist(wireValues, persistForm, persistMeta)
            } finally {
              persistingRef.current -= 1
              persistValuesSnapshotRef.current = null
              if (persistingRef.current === 0) {
                endContentFormPersistAcknowledgedResetEpoch(persistForm)
              }
              probeFormSaveLifecyclePersistWindowTransition({
                transition: 'persisting-exit',
                provenance: 'useContentFormSubmit:persist-callback-finally',
                persistingRef: persistingRef.current,
                persistSuperseded: persistSupersededRef.current,
                stamp: stampRef.current,
              })
            }
          },
        })
      } finally {
        commitPipelineActiveRef.current = false
        commitPipelineValuesSnapshotRef.current = null
        probeFormSaveLifecyclePersistWindowTransition({
          transition: 'commit-pipeline-exit',
          provenance: 'useContentFormSubmit:submit-finally',
          persistingRef: persistingRef.current,
          persistSuperseded: persistSupersededRef.current,
          stamp: stampRef.current,
        })
      }

      if (result.kind === 'superseded') throw new ContentFormSubmitSuperseded()
      setProducerSession(
        realignFormValidationProducerSessionStamps(result.session, stampRef.current),
      )
      setSnapshotStamp(stampRef.current)
      if (result.kind === 'validation-blocked') {
        throw new ContentFormSubmitValidationFailed()
      }
      if (result.kind === 'persist-failed') {
        throw result.error
      }
    },
  })

  const replaceSlot = useCallback(
    (slot: FormValidationProducerSlot, issues: readonly FormIssue[]) => {
      setProducerSession((prev) => {
        const stamp = stampRef.current
        let slotIssues = issues
        if (slot === 'interactive') {
          const apiState = prev.slots.api
          if (
            apiState &&
            !isFormValidationProducerSlotStale(apiState, stamp) &&
            apiState.issues.length > 0
          ) {
            slotIssues = []
          }
        }
        return ingestContentFormValidationIssues(prev, slot, stamp, slotIssues)
      })
    },
    [setProducerSession],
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
  // eslint-disable-next-line react-hooks/refs -- intentional render-time ref sync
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
