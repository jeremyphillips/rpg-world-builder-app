import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MutableRefObject,
  type ReactNode,
} from 'react'
import { ConfirmDialog } from '@rpg/ui'

import {
  createInitialLeaveLifecycleState,
  leaveLifecycleConsumeBypass,
  leaveLifecycleHasArmedBypass,
  leaveLifecycleOnConfirmDiscard,
  leaveLifecycleOnDialogOpenChange,
  leaveLifecycleOnKeepEditing,
  leaveLifecycleOnProceedInterrupted,
  leaveLifecycleOnRouterBlocked,
  leaveLifecycleOnSettled,
  leaveLifecycleOnUnmount,
  leaveLifecycleRequest,
  leaveLifecycleRunTrusted,
  type LeaveLifecycleModel,
  type LeaveLifecycleState,
  type LeaveTransitionResult,
} from './form-leave-lifecycle.lib'

const DISCARD_CHANGES_HEADLINE = 'Discard changes?'
const DISCARD_CHANGES_DESCRIPTION = 'You have unsaved changes. Leaving now will lose them.'
const DISCARD_CHANGES_CONFIRM_LABEL = 'Discard'
const DISCARD_CHANGES_CANCEL_LABEL = 'Keep editing'

export type RunTrustedOptions = {
  /** When false, runs the continuation without arming a one-shot router bypass. */
  bypassRouter?: boolean
}

export type UnsavedChangesConfirmController = {
  isDirty: boolean
  request: (continuation: () => void, onCancel?: () => void) => void
  runTrusted: (continuation: () => void, options?: RunTrustedOptions) => void
  /** Consumes a one-shot router bypass issued by discard or `runTrusted`. */
  consumeTrustedBypass: () => boolean
  /** Router adapter — pending block without dialog. */
  onRouterBlocked: (options: { pending: boolean }) => void
  /** Navigation settled after discard or trusted proceed. */
  onRouterSettled: () => void
  /** Proceed did not complete; clears bypass and optionally re-opens confirm. */
  onProceedInterrupted: (options: { blockerStillBlocked: boolean }) => void
  getLeaveLifecyclePhase: () => LeaveLifecycleState
  hasArmedBypass: () => boolean
  dialog: ReactNode
}

function applyTransition(
  setLifecycle: (next: LeaveLifecycleModel) => void,
  lifecycleRef: MutableRefObject<LeaveLifecycleModel>,
  result: LeaveTransitionResult,
  pendingContinuationRef: MutableRefObject<(() => void) | null>,
  pendingCancelRef: MutableRefObject<(() => void) | null>,
  blockerResetRef: MutableRefObject<(() => void) | null>,
) {
  lifecycleRef.current = result.state
  setLifecycle(result.state)

  if (result.runContinuationImmediately) {
    pendingContinuationRef.current?.()
    pendingContinuationRef.current = null
    pendingCancelRef.current = null
    return
  }

  const { effects } = result

  const cancel = effects.invokeOnCancel ? pendingCancelRef.current : null
  const blockerReset = effects.invokeBlockerReset ? blockerResetRef.current : null

  if (effects.invokeOnCancel) {
    pendingCancelRef.current = null
  }

  if (cancel && blockerReset && cancel === blockerReset) {
    cancel()
    blockerResetRef.current = null
  } else {
    cancel?.()
    if (blockerReset) {
      blockerReset()
    }
  }

  if (effects.invokeContinuation) {
    const continuation = pendingContinuationRef.current
    pendingContinuationRef.current = null
    pendingCancelRef.current = null
    continuation?.()
  }
}

export function useUnsavedChangesConfirm({
  isDirty,
}: {
  isDirty: boolean
}): UnsavedChangesConfirmController {
  const [lifecycle, setLifecycle] = useState(createInitialLeaveLifecycleState)
  const lifecycleRef = useRef(lifecycle)
  useEffect(() => {
    lifecycleRef.current = lifecycle
  }, [lifecycle])

  const pendingContinuationRef = useRef<(() => void) | null>(null)
  const pendingCancelRef = useRef<(() => void) | null>(null)
  const blockerResetRef = useRef<(() => void) | null>(null)

  const commit = useCallback((result: LeaveTransitionResult) => {
    applyTransition(
      setLifecycle,
      lifecycleRef,
      result,
      pendingContinuationRef,
      pendingCancelRef,
      blockerResetRef,
    )
  }, [])

  useEffect(() => {
    return () => {
      lifecycleRef.current = leaveLifecycleOnUnmount(lifecycleRef.current)
    }
  }, [])

  const request = useCallback(
    (continuation: () => void, onCancel?: () => void) => {
      pendingContinuationRef.current = continuation
      pendingCancelRef.current = onCancel ?? null
      blockerResetRef.current = onCancel ?? null

      const result = leaveLifecycleRequest(lifecycleRef.current, { isDirty })
      if (result.runContinuationImmediately) {
        continuation()
        pendingContinuationRef.current = null
        pendingCancelRef.current = null
        return
      }
      commit(result)
    },
    [commit, isDirty],
  )

  const runTrusted = useCallback(
    (continuation: () => void, options?: RunTrustedOptions) => {
      const bypassRouter = options?.bypassRouter !== false
      commit(leaveLifecycleRunTrusted(lifecycleRef.current, { bypassRouter }))
      continuation()
    },
    [commit],
  )

  const consumeTrustedBypass = useCallback(() => {
    const { state, consumed } = leaveLifecycleConsumeBypass(lifecycleRef.current)
    if (!consumed) {
      return false
    }
    lifecycleRef.current = state
    setLifecycle(state)
    return true
  }, [])

  const onRouterBlocked = useCallback(
    (options: { pending: boolean }) => {
      commit(leaveLifecycleOnRouterBlocked(lifecycleRef.current, options))
    },
    [commit],
  )

  const onRouterSettled = useCallback(() => {
    commit(leaveLifecycleOnSettled(lifecycleRef.current))
  }, [commit])

  const onProceedInterrupted = useCallback(
    (options: { blockerStillBlocked: boolean }) => {
      commit(leaveLifecycleOnProceedInterrupted(lifecycleRef.current, options))
    },
    [commit],
  )

  const getLeaveLifecyclePhase = useCallback(() => lifecycleRef.current.phase, [])

  const hasArmedBypass = useCallback(() => leaveLifecycleHasArmedBypass(lifecycleRef.current), [])

  const handleConfirm = useCallback(() => {
    commit(leaveLifecycleOnConfirmDiscard(lifecycleRef.current))
  }, [commit])

  const handleCancel = useCallback(() => {
    commit(leaveLifecycleOnKeepEditing(lifecycleRef.current))
  }, [commit])

  const handleOpenChange = useCallback(
    (open: boolean) => {
      commit(leaveLifecycleOnDialogOpenChange(lifecycleRef.current, open))
    },
    [commit],
  )

  const dialog = (
    <ConfirmDialog
      open={lifecycle.dialogOpen}
      onOpenChange={handleOpenChange}
      headline={DISCARD_CHANGES_HEADLINE}
      description={DISCARD_CHANGES_DESCRIPTION}
      confirmLabel={DISCARD_CHANGES_CONFIRM_LABEL}
      cancelLabel={DISCARD_CHANGES_CANCEL_LABEL}
      confirmVariant="destructive"
      onConfirm={handleConfirm}
      onCancel={handleCancel}
    />
  )

  return {
    isDirty,
    request,
    runTrusted,
    consumeTrustedBypass,
    onRouterBlocked,
    onRouterSettled,
    onProceedInterrupted,
    getLeaveLifecyclePhase,
    hasArmedBypass,
    dialog,
  }
}
