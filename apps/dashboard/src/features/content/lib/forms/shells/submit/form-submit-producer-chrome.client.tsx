'use client'

import React, { useContext, useEffect, useMemo } from 'react'
import { useFormContext } from 'react-hook-form'
import {
  FormUiContext,
  FormValidationInteractiveProducerBridge,
  FormValidationProducerProvider,
  type FormIssue,
  type FormItem,
  type FormValidationProducerSession,
  type FormValidationProducerSlot,
} from '@rpg/ui/form'

import { consumeContentFormPersistBaselineReset } from './content-form-persist-baseline-reset.lib'

export type FormSubmitStampWatchRefs = {
  stampRef: React.MutableRefObject<number>
  stampWatchLeasesRef: React.MutableRefObject<number>
  stampWatchCleanupRef: React.MutableRefObject<(() => void) | null>
  persistingRef: React.MutableRefObject<number>
  persistValuesSnapshotRef: React.MutableRefObject<string | null>
  persistSupersededRef: React.MutableRefObject<boolean>
  uiRef: React.MutableRefObject<Pick<
    import('@rpg/ui/form').FormUiContextValue,
    'markSubmitAttempted' | 'markPublishAttempted' | 'addValidationSessionExpandKeys'
  > | null>
  setSnapshotStamp: (stamp: number) => void
}

export type FormSubmitProducerChromeSnapshot = {
  mountProducerChrome: boolean
  producerSession: FormValidationProducerSession
  snapshotStamp: number
  replaceSlot: (slot: FormValidationProducerSlot, issues: readonly FormIssue[]) => void
  interactiveResolverFields: FormItem[]
  stampWatchRefs: FormSubmitStampWatchRefs
}

function useFormSubmitProducerStampWatch(refs: FormSubmitStampWatchRefs) {
  const ui = useContext(FormUiContext)
  refs.uiRef.current = ui
  const rhf = useFormContext()
  useEffect(() => {
    if (!rhf) return
    refs.stampWatchLeasesRef.current += 1
    if (refs.stampWatchLeasesRef.current === 1) {
      const subscription = rhf.watch((_values, info) => {
        if (refs.persistingRef.current > 0) {
          if (info.name === undefined && consumeContentFormPersistBaselineReset(rhf)) return
          const snapshot = refs.persistValuesSnapshotRef.current
          const shouldBumpForWholeForm =
            info.name === undefined &&
            snapshot !== null &&
            JSON.stringify(rhf.getValues()) !== snapshot
          const shouldBumpForField = info.name !== undefined
          if (shouldBumpForWholeForm || shouldBumpForField) {
            refs.persistSupersededRef.current = true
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
  }, [rhf])
}

/** Stable shell type — reads live producer chrome from `chromeRef` without remounting on session updates. */
export function FormSubmitProducerStampBridge({
  chromeRef,
}: {
  chromeRef: React.MutableRefObject<FormSubmitProducerChromeSnapshot>
}) {
  useFormSubmitProducerStampWatch(chromeRef.current.stampWatchRefs)
  if (!chromeRef.current.mountProducerChrome) return null
  return null
}

export function FormSubmitProducerBoundary({
  children,
  chromeRef,
}: {
  children: React.ReactNode
  chromeRef: React.MutableRefObject<FormSubmitProducerChromeSnapshot>
}) {
  const snapshot = chromeRef.current
  useFormSubmitProducerStampWatch(snapshot.stampWatchRefs)

  if (!snapshot.mountProducerChrome) {
    return <>{children}</>
  }

  const value = useMemo(
    () => ({
      session: snapshot.producerSession,
      stamp: snapshot.snapshotStamp,
      replaceSlot: snapshot.replaceSlot,
    }),
    [snapshot.producerSession, snapshot.replaceSlot, snapshot.snapshotStamp],
  )

  return (
    <FormValidationProducerProvider {...value}>
      <FormValidationInteractiveProducerBridge fields={snapshot.interactiveResolverFields} />
      {children}
    </FormValidationProducerProvider>
  )
}
