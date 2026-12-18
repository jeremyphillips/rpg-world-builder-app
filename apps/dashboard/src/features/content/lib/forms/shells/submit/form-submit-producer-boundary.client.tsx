'use client'

import React, { useContext, useEffect, useLayoutEffect, useMemo } from 'react'
import { useFormContext } from 'react-hook-form'
import {
  FormUiContext,
  FormValidationInteractiveProducerBridge,
  FormValidationProducerProvider,
  type FormIssue,
  type FormItem,
  type FormUiContextValue,
  type FormValidationProducerSession,
  type FormValidationProducerSlot,
} from '@rpg/ui/form'

import {
  consumeContentFormPersistBaselineReset,
  hasContentFormPersistAcknowledgedResetEpochActive,
  hasContentFormPersistBaselineResetPending,
  isPersistWindowNamedFieldUserAuthoredDivergence,
  isPersistWindowWholeFormUserAuthoredDivergence,
} from './content-form-persist-baseline-reset.lib'
import { probeFormSaveLifecyclePersistSupersededMutation } from '../../save-diagnostics/form-save-lifecycle-persist-window-probe.lib'

function areAuthoringSnapshotsEqual(
  left: Record<string, unknown>,
  right: Record<string, unknown>,
): boolean {
  const keys = new Set([...Object.keys(left), ...Object.keys(right)])
  for (const key of keys) {
    if (JSON.stringify(left[key]) !== JSON.stringify(right[key])) {
      return false
    }
  }
  return true
}

export type FormSubmitStampWatchRefs = {
  stampRef: React.RefObject<number>
  stampWatchLeasesRef: React.RefObject<number>
  stampWatchCleanupRef: React.RefObject<(() => void) | null>
  persistingRef: React.RefObject<number>
  persistValuesSnapshotRef: React.RefObject<string | null>
  persistSupersededRef: React.RefObject<boolean>
  /** True while commit pipeline runs before persist; suppresses no-op stamp bumps. */
  commitPipelineActiveRef: React.RefObject<boolean>
  commitPipelineValuesSnapshotRef: React.RefObject<Record<string, unknown> | null>
  uiRef: React.RefObject<Pick<
    FormUiContextValue,
    'markSubmitAttempted' | 'markPublishAttempted' | 'addValidationSessionExpandKeys'
  > | null>
  setSnapshotStamp: (stamp: number) => void
}

export type FormSubmitProducerBoundarySnapshot = {
  mountProducerChrome: boolean
  producerSession: FormValidationProducerSession
  snapshotStamp: number
  replaceSlot: (slot: FormValidationProducerSlot, issues: readonly FormIssue[]) => void
  interactiveResolverFields: FormItem[]
  stampWatchRefsRef: React.RefObject<FormSubmitStampWatchRefs>
}

export type FormSubmitProducerBoundaryProps = FormSubmitProducerBoundarySnapshot & {
  children: React.ReactNode
}

function useFormSubmitProducerStampWatch(
  stampWatchRefsRef: React.RefObject<FormSubmitStampWatchRefs | null>,
) {
  const ui = useContext(FormUiContext)
  const rhf = useFormContext()
  useLayoutEffect(() => {
    if (stampWatchRefsRef.current) stampWatchRefsRef.current.uiRef.current = ui
  })
  useEffect(() => {
    const refs = stampWatchRefsRef.current
    if (!rhf || !refs) return
    refs.stampWatchLeasesRef.current += 1
    if (refs.stampWatchLeasesRef.current === 1) {
      const subscription = rhf.watch((_values, info) => {
        if (refs.commitPipelineActiveRef.current) {
          const pipelineSnapshot = refs.commitPipelineValuesSnapshotRef.current
          const liveValues = rhf.getValues() as Record<string, unknown>
          if (
            pipelineSnapshot !== null &&
            areAuthoringSnapshotsEqual(liveValues, pipelineSnapshot)
          ) {
            return
          }
        }
        if (hasContentFormPersistBaselineResetPending(rhf)) {
          if (info.name === undefined && refs.persistingRef.current === 0) {
            consumeContentFormPersistBaselineReset(rhf)
          }
          return
        }
        if (refs.persistingRef.current > 0) {
          const snapshot = refs.persistValuesSnapshotRef.current
          const shouldBumpForWholeForm =
            info.name === undefined && isPersistWindowWholeFormUserAuthoredDivergence(rhf, snapshot)
          const shouldBumpForField =
            info.name !== undefined &&
            isPersistWindowNamedFieldUserAuthoredDivergence(rhf, info.name, snapshot)
          if (shouldBumpForWholeForm || shouldBumpForField) {
            const supersededBefore = refs.persistSupersededRef.current
            refs.persistSupersededRef.current = true
            probeFormSaveLifecyclePersistSupersededMutation({
              mutation: 'set-true',
              provenance: 'form-submit-producer-stamp-watch:mid-persist-divergence',
              lifecycleStage: 'watch',
              watchKind: shouldBumpForWholeForm ? 'whole-form' : 'named-field',
              watchFieldName: info.name,
              stamp: refs.stampRef.current,
              persistingRef: refs.persistingRef.current,
              commitPipelineActive: refs.commitPipelineActiveRef.current,
              baselineResetPending: hasContentFormPersistBaselineResetPending(rhf),
              acknowledgedResetEpoch: hasContentFormPersistAcknowledgedResetEpochActive(rhf),
              persistSupersededBefore: supersededBefore,
              form: rhf,
            })
            refs.stampRef.current += 1
            refs.setSnapshotStamp(refs.stampRef.current)
            if (shouldBumpForWholeForm && snapshot !== null) {
              refs.persistValuesSnapshotRef.current = JSON.stringify(rhf.getValues())
            }
          }
          return
        }
        refs.stampRef.current += 1
        refs.setSnapshotStamp(refs.stampRef.current)
      })
      refs.stampWatchCleanupRef.current = () => subscription.unsubscribe()
    }
    return () => {
      refs.stampWatchLeasesRef.current -= 1
      if (refs.stampWatchLeasesRef.current === 0) {
        refs.stampWatchCleanupRef.current?.()
        refs.stampWatchCleanupRef.current = null
      }
    }
  }, [rhf, stampWatchRefsRef, ui])
}

/** Headless stamp subscription; keeps producer chrome out of the main boundary tree. */
export function FormSubmitProducerStampBridge({
  mountProducerChrome,
  stampWatchRefsRef,
}: Pick<FormSubmitProducerBoundarySnapshot, 'mountProducerChrome' | 'stampWatchRefsRef'>) {
  useFormSubmitProducerStampWatch(stampWatchRefsRef)
  if (!mountProducerChrome) return null
  return null
}

export function FormSubmitProducerBoundary({
  children,
  mountProducerChrome,
  producerSession,
  snapshotStamp,
  replaceSlot,
  interactiveResolverFields,
  stampWatchRefsRef,
}: FormSubmitProducerBoundaryProps) {
  useFormSubmitProducerStampWatch(stampWatchRefsRef)

  const value = useMemo(
    () => ({
      session: producerSession,
      stamp: snapshotStamp,
      replaceSlot,
    }),
    [producerSession, replaceSlot, snapshotStamp],
  )

  if (!mountProducerChrome) {
    return <>{children}</>
  }

  return (
    <FormValidationProducerProvider {...value}>
      <FormValidationInteractiveProducerBridge fields={interactiveResolverFields} />
      {children}
    </FormValidationProducerProvider>
  )
}
