import { useCallback, useContext, useEffect, useRef } from 'react'
import { UNSAFE_DataRouterContext, useBlocker, useLocation } from 'react-router-dom'
import { useFormBodyUnsaved } from '@rpg/ui/form'

import { useSubclassUnsavedEditsBlocking } from '@/features/content/classes/hooks/use-subclass-unsaved-edits'

import { composeFormLeaveDirty } from './form-leave-dirty'
import { isInFormOnlyNavigation } from './form-in-form-navigation.lib'
import { shouldPromptBeforeUnload } from './form-leave-lifecycle.lib'
import {
  useUnsavedChangesConfirm,
  type UnsavedChangesConfirmController,
} from './use-unsaved-changes-confirm'

export type FormLeaveGuardInFormNavigation = {
  /** Query params the mounted shell treats as in-form state (e.g. content `tab`). */
  inFormSearchParams?: readonly string[]
}

function useComposedFormDirtyState(extraUnsavedEdits?: boolean) {
  const bodyDirty = useFormBodyUnsaved()
  const subclassEdits = useSubclassUnsavedEditsBlocking()
  return composeFormLeaveDirty({ bodyDirty, extraUnsavedEdits, subclassEdits })
}

function useFormLeaveBeforeUnload({
  enabled,
  isDirty,
  pending,
  discardGuard,
}: {
  enabled: boolean
  isDirty: boolean
  pending: boolean
  discardGuard: UnsavedChangesConfirmController
}) {
  const isDirtyRef = useRef(isDirty)
  const pendingRef = useRef(pending)
  const discardGuardRef = useRef(discardGuard)

  isDirtyRef.current = isDirty
  pendingRef.current = pending
  discardGuardRef.current = discardGuard

  useEffect(() => {
    if (!enabled) {
      return undefined
    }

    const handler = (event: BeforeUnloadEvent) => {
      const guard = discardGuardRef.current
      const shouldPrompt = shouldPromptBeforeUnload({
        isDirty: isDirtyRef.current,
        pending: pendingRef.current,
        phase: guard.getLeaveLifecyclePhase(),
        hasArmedBypass: guard.hasArmedBypass(),
      })

      if (!shouldPrompt) {
        return
      }

      event.preventDefault()
      event.returnValue = ''
    }

    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [enabled])
}

function FormUnsavedChangesRouterAdapterInner({
  discardGuard,
  inFormNavigation,
  pending = false,
}: {
  discardGuard: UnsavedChangesConfirmController
  inFormNavigation?: FormLeaveGuardInFormNavigation
  pending?: boolean
}) {
  const location = useLocation()
  const locationAtProceedRef = useRef(location)
  const proceedPhaseRef = useRef(false)

  const isDirtyRef = useRef(discardGuard.isDirty)
  const pendingRef = useRef(pending)
  const discardGuardRef = useRef(discardGuard)

  isDirtyRef.current = discardGuard.isDirty
  pendingRef.current = pending
  discardGuardRef.current = discardGuard

  const shouldBlockNavigationRef = useRef<
    (args: {
      currentLocation: { pathname: string; search: string }
      nextLocation: { pathname: string; search: string }
    }) => boolean
  >(() => false)

  shouldBlockNavigationRef.current = ({ currentLocation, nextLocation }) => {
    if (
      currentLocation.pathname === nextLocation.pathname &&
      currentLocation.search === nextLocation.search
    ) {
      return false
    }
    if (discardGuardRef.current.consumeTrustedBypass()) {
      return false
    }
    if (
      isInFormOnlyNavigation(currentLocation, nextLocation, inFormNavigation?.inFormSearchParams) &&
      !pendingRef.current
    ) {
      return false
    }
    return pendingRef.current || isDirtyRef.current
  }

  const shouldBlockNavigation = useCallback(
    (args: {
      currentLocation: { pathname: string; search: string }
      nextLocation: { pathname: string; search: string }
    }) => shouldBlockNavigationRef.current(args),
    [],
  )

  const blocker = useBlocker(shouldBlockNavigation)
  const handledBlockRef = useRef(false)
  const blockerStateRef = useRef(blocker.state)

  useEffect(() => {
    if (blocker.state === 'blocked' && !discardGuard.isDirty && !pending) {
      blocker.reset?.()
    }
  }, [blocker, discardGuard.isDirty, pending])

  useEffect(() => {
    const guard = discardGuardRef.current
    const previousBlockerState = blockerStateRef.current
    blockerStateRef.current = blocker.state

    if (blocker.state === 'blocked') {
      if (pending) {
        handledBlockRef.current = false
        guard.onRouterBlocked({ pending: true })
        blocker.reset?.()
        return
      }

      if (handledBlockRef.current) {
        return
      }

      handledBlockRef.current = true
      guard.request(
        () => {
          proceedPhaseRef.current = true
          locationAtProceedRef.current = location
          blocker.proceed?.()
        },
        () => blocker.reset?.(),
      )
      return
    }

    handledBlockRef.current = false

    if (!proceedPhaseRef.current || previousBlockerState !== 'blocked') {
      return
    }

    const phase = guard.getLeaveLifecyclePhase()
    if (phase !== 'discarding' && phase !== 'trusted') {
      proceedPhaseRef.current = false
      return
    }

    const locationChanged =
      location.pathname !== locationAtProceedRef.current.pathname ||
      location.search !== locationAtProceedRef.current.search

    proceedPhaseRef.current = false

    if (locationChanged || blocker.state === 'unblocked') {
      guard.onRouterSettled()
      return
    }

    guard.onProceedInterrupted({ blockerStillBlocked: blocker.state === 'blocked' })
  }, [blocker, blocker.state, location, pending])

  useEffect(() => {
    const guard = discardGuardRef.current
    const phase = guard.getLeaveLifecyclePhase()
    if (phase !== 'discarding' && phase !== 'trusted' && !guard.hasArmedBypass()) {
      return
    }

    guard.onRouterSettled()
    proceedPhaseRef.current = false
  }, [location.pathname, location.search])

  return null
}

function FormUnsavedChangesRouterAdapter({
  discardGuard,
  enabled = true,
  inFormNavigation,
  pending,
}: {
  discardGuard: UnsavedChangesConfirmController
  enabled?: boolean
  inFormNavigation?: FormLeaveGuardInFormNavigation
  pending?: boolean
}) {
  const dataRouter = useContext(UNSAFE_DataRouterContext)
  if (!dataRouter || !enabled) return null
  return (
    <FormUnsavedChangesRouterAdapterInner
      discardGuard={discardGuard}
      inFormNavigation={inFormNavigation}
      pending={pending}
    />
  )
}

function FormUnsavedChangesGuardInternal({
  extraUnsavedEdits,
  enabled = true,
  inFormNavigation,
  renderDialog = true,
  pending,
}: {
  extraUnsavedEdits?: boolean
  enabled?: boolean
  inFormNavigation?: FormLeaveGuardInFormNavigation
  renderDialog?: boolean
  pending?: boolean
}) {
  const composedIsDirty = useComposedFormDirtyState(extraUnsavedEdits)
  const discardGuard = useUnsavedChangesConfirm({ isDirty: composedIsDirty })

  useFormLeaveBeforeUnload({
    enabled,
    isDirty: composedIsDirty,
    pending: pending ?? false,
    discardGuard,
  })

  return (
    <>
      {renderDialog ? discardGuard.dialog : null}
      <FormUnsavedChangesRouterAdapter
        discardGuard={discardGuard}
        enabled={enabled}
        inFormNavigation={inFormNavigation}
        pending={pending}
      />
    </>
  )
}

function FormUnsavedChangesGuardWithExternal({
  discardGuard,
  enabled = true,
  inFormNavigation,
  pending,
}: {
  discardGuard: UnsavedChangesConfirmController
  enabled?: boolean
  inFormNavigation?: FormLeaveGuardInFormNavigation
  pending?: boolean
}) {
  useFormLeaveBeforeUnload({
    enabled,
    isDirty: discardGuard.isDirty,
    pending: pending ?? false,
    discardGuard,
  })

  return (
    <FormUnsavedChangesRouterAdapter
      discardGuard={discardGuard}
      enabled={enabled}
      inFormNavigation={inFormNavigation}
      pending={pending}
    />
  )
}

/** Blocks in-app navigation while the surrounding form is dirty; shows ConfirmDialog. */
export function FormUnsavedChangesGuard({
  extraUnsavedEdits,
  discardGuard: externalDiscardGuard,
  enabled = true,
  inFormNavigation,
  renderDialog = true,
  pending,
}: {
  /** Additive extras beyond body baseline divergence and subclass edits — never suppresses body unsaved state. */
  extraUnsavedEdits?: boolean
  discardGuard?: UnsavedChangesConfirmController
  enabled?: boolean
  /** Declares in-form query params for tab-style navigation. */
  inFormNavigation?: FormLeaveGuardInFormNavigation
  /** When a parent shell already renders `discardGuard.dialog`, pass false. */
  renderDialog?: boolean
  /** When true, blocks navigation without opening the discard dialog. */
  pending?: boolean
} = {}) {
  if (externalDiscardGuard) {
    return (
      <FormUnsavedChangesGuardWithExternal
        discardGuard={externalDiscardGuard}
        enabled={enabled}
        inFormNavigation={inFormNavigation}
        pending={pending}
      />
    )
  }

  return (
    <FormUnsavedChangesGuardInternal
      extraUnsavedEdits={extraUnsavedEdits}
      enabled={enabled}
      inFormNavigation={inFormNavigation}
      renderDialog={renderDialog}
      pending={pending}
    />
  )
}

export type { UnsavedChangesConfirmController } from './use-unsaved-changes-confirm'
