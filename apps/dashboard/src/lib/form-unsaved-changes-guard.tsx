import { useCallback, useContext, useEffect, useRef } from 'react'
import { useFormState } from 'react-hook-form'
import { UNSAFE_DataRouterContext, useBlocker } from 'react-router-dom'

import { useSubclassUnsavedEditsBlocking } from '@/features/content/classes/hooks/use-subclass-unsaved-edits'

import { composeFormLeaveDirty } from './form-leave-dirty'
import { isInFormOnlyNavigation } from './form-in-form-navigation.lib'
import {
  useUnsavedChangesConfirm,
  type UnsavedChangesConfirmController,
} from './use-unsaved-changes-confirm'

export type FormLeaveGuardInFormNavigation = {
  /** Query params the mounted shell treats as in-form state (e.g. content `tab`). */
  inFormSearchParams?: readonly string[]
  /** Mounted shell identity (e.g. content `formKey` / entity key). */
  formIdentity?: string
}

function useComposedFormDirtyState(extraUnsavedEdits?: boolean) {
  const { dirtyFields } = useFormState()
  const subclassEdits = useSubclassUnsavedEditsBlocking()
  return composeFormLeaveDirty({ dirtyFields, extraUnsavedEdits, subclassEdits })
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
  const isDirtyRef = useRef(discardGuard.isDirty)
  const pendingRef = useRef(pending)
  const discardGuardRef = useRef(discardGuard)

  isDirtyRef.current = discardGuard.isDirty
  pendingRef.current = pending
  discardGuardRef.current = discardGuard

  const shouldBlockNavigationRef = useRef(
    (_args: {
      currentLocation: { pathname: string; search: string }
      nextLocation: { pathname: string; search: string }
    }) => false,
  )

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
      isInFormOnlyNavigation(
        currentLocation,
        nextLocation,
        inFormNavigation?.inFormSearchParams,
        inFormNavigation?.formIdentity,
      ) &&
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

  useEffect(() => {
    if (blocker.state === 'blocked' && !discardGuard.isDirty && !pending) {
      blocker.reset?.()
    }
  }, [blocker, discardGuard.isDirty, pending])

  useEffect(() => {
    if (blocker.state !== 'blocked') {
      handledBlockRef.current = false
      return
    }
    if (handledBlockRef.current) return

    handledBlockRef.current = true

    if (pending) {
      blocker.reset?.()
      return
    }

    discardGuard.request(
      () => blocker.proceed?.(),
      () => blocker.reset?.(),
    )
  }, [blocker, discardGuard, pending])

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

/** Blocks in-app navigation while the surrounding form is dirty; shows ConfirmDialog. */
export function FormUnsavedChangesGuard({
  extraUnsavedEdits,
  discardGuard: externalDiscardGuard,
  enabled = true,
  inFormNavigation,
  renderDialog = true,
  pending,
}: {
  /** Additive extras beyond body dirtyFields and subclass edits — never suppresses body dirtiness. */
  extraUnsavedEdits?: boolean
  discardGuard?: UnsavedChangesConfirmController
  enabled?: boolean
  /** Declares in-form query params and mounted form identity for tab-style navigation. */
  inFormNavigation?: FormLeaveGuardInFormNavigation
  /** When a parent shell already renders `discardGuard.dialog`, pass false. */
  renderDialog?: boolean
  /** When true, blocks navigation without opening the discard dialog. */
  pending?: boolean
} = {}) {
  if (externalDiscardGuard) {
    return (
      <FormUnsavedChangesRouterAdapter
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
