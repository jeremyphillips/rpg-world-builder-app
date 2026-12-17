export type LeaveLifecycleState =
  | 'idle'
  | 'blocked'
  | 'confirming'
  | 'discarding'
  | 'cancelling'
  | 'trusted'
  | 'settled'

export type LeaveLifecycleModel = {
  phase: LeaveLifecycleState
  attemptId: number
  armedBypassAttemptId: number | null
  dialogOpen: boolean
}

export type LeaveLifecycleEffects = {
  invokeContinuation?: boolean
  invokeOnCancel?: boolean
  invokeBlockerReset?: boolean
}

export type LeaveTransitionResult = {
  state: LeaveLifecycleModel
  effects: LeaveLifecycleEffects
  /** When true, the caller should run the imperative continuation synchronously (clean request). */
  runContinuationImmediately?: boolean
}

const DIALOG_STACKING_PHASES: ReadonlySet<LeaveLifecycleState> = new Set([
  'confirming',
  'discarding',
  'trusted',
  'cancelling',
])

export function createInitialLeaveLifecycleState(): LeaveLifecycleModel {
  return {
    phase: 'idle',
    attemptId: 0,
    armedBypassAttemptId: null,
    dialogOpen: false,
  }
}

function withNextAttempt(state: LeaveLifecycleModel): LeaveLifecycleModel {
  const nextId = state.attemptId + 1
  return { ...state, attemptId: nextId }
}

function armBypass(state: LeaveLifecycleModel): LeaveLifecycleModel {
  const next = withNextAttempt(state)
  return { ...next, armedBypassAttemptId: next.attemptId }
}

/** Router reported `blocker.state === 'blocked'`. */
export function leaveLifecycleOnRouterBlocked(
  state: LeaveLifecycleModel,
  { pending }: { pending: boolean },
): LeaveTransitionResult {
  if (pending) {
    return {
      state: clearBypass({
        ...state,
        phase: 'idle',
        dialogOpen: false,
      }),
      effects: { invokeBlockerReset: true },
    }
  }

  if (DIALOG_STACKING_PHASES.has(state.phase)) {
    return { state, effects: {} }
  }

  const blocked: LeaveLifecycleModel = {
    ...withNextAttempt(state),
    phase: 'blocked',
    dialogOpen: false,
  }

  const confirming: LeaveLifecycleModel = {
    ...blocked,
    phase: 'confirming',
    dialogOpen: true,
  }

  return { state: confirming, effects: {} }
}

/** Imperative leave request (router adapter or direct callers). */
export function leaveLifecycleRequest(
  state: LeaveLifecycleModel,
  { isDirty }: { isDirty: boolean },
): LeaveTransitionResult {
  if (!isDirty) {
    return { state, effects: {}, runContinuationImmediately: true }
  }

  if (DIALOG_STACKING_PHASES.has(state.phase)) {
    return { state, effects: {} }
  }

  const confirming: LeaveLifecycleModel = {
    ...withNextAttempt(state),
    phase: 'confirming',
    dialogOpen: true,
  }

  return { state: confirming, effects: {} }
}

const OPEN_CHANGE_NOOP_PHASES: ReadonlySet<LeaveLifecycleState> = new Set([
  'discarding',
  'trusted',
  'cancelling',
  'settled',
])

/** ConfirmDialog `onOpenChange(false)` — backdrop, Escape, etc. */
export function leaveLifecycleOnDialogOpenChange(
  state: LeaveLifecycleModel,
  open: boolean,
): LeaveTransitionResult {
  if (open) {
    return { state, effects: {} }
  }

  if (OPEN_CHANGE_NOOP_PHASES.has(state.phase)) {
    return { state, effects: {} }
  }

  if (state.phase !== 'confirming') {
    return { state, effects: {} }
  }

  const cancelling: LeaveLifecycleModel = clearBypass({
    ...state,
    phase: 'cancelling',
    dialogOpen: false,
  })

  const idle: LeaveLifecycleModel = {
    ...cancelling,
    phase: 'idle',
  }

  return {
    state: idle,
    effects: { invokeOnCancel: true, invokeBlockerReset: true },
  }
}

/** User chose Discard in the confirm dialog. */
export function leaveLifecycleOnConfirmDiscard(state: LeaveLifecycleModel): LeaveTransitionResult {
  if (state.phase !== 'confirming') {
    return { state, effects: {} }
  }

  const discarding: LeaveLifecycleModel = {
    ...armBypass(state),
    phase: 'discarding',
    dialogOpen: false,
  }

  return {
    state: discarding,
    effects: { invokeContinuation: true },
  }
}

/** User chose Keep editing (same as successful cancel path without open-change). */
export function leaveLifecycleOnKeepEditing(state: LeaveLifecycleModel): LeaveTransitionResult {
  if (state.phase !== 'confirming') {
    return { state, effects: {} }
  }

  const cancelling: LeaveLifecycleModel = clearBypass({
    ...state,
    phase: 'cancelling',
    dialogOpen: false,
  })

  const idle: LeaveLifecycleModel = {
    ...cancelling,
    phase: 'idle',
  }

  return {
    state: idle,
    effects: { invokeOnCancel: true, invokeBlockerReset: true },
  }
}

export function leaveLifecycleRunTrusted(
  state: LeaveLifecycleModel,
  { bypassRouter }: { bypassRouter: boolean },
): LeaveTransitionResult {
  let next = withNextAttempt({
    ...state,
    phase: 'trusted',
    dialogOpen: false,
  })

  if (bypassRouter) {
    next = { ...next, armedBypassAttemptId: next.attemptId }
  }

  return { state: next, effects: {} }
}

/** Blocker predicate — consumes the single-use bypass when armed. */
export function leaveLifecycleConsumeBypass(state: LeaveLifecycleModel): {
  state: LeaveLifecycleModel
  consumed: boolean
} {
  if (state.armedBypassAttemptId === null) {
    return { state, consumed: false }
  }

  return {
    state: clearBypass(state),
    consumed: true,
  }
}

export function leaveLifecycleHasArmedBypass(state: LeaveLifecycleModel): boolean {
  return state.armedBypassAttemptId !== null
}

/** Navigation completed (location change or blocker unblocked after proceed). */
export function leaveLifecycleOnSettled(state: LeaveLifecycleModel): LeaveTransitionResult {
  const settled: LeaveLifecycleModel = clearBypass({
    ...state,
    phase: 'settled',
    dialogOpen: false,
  })

  const idle: LeaveLifecycleModel = {
    ...settled,
    phase: 'idle',
  }

  return { state: idle, effects: {} }
}

/** Proceed did not complete — clear bypass and avoid stacking dialogs. */
export function leaveLifecycleOnProceedInterrupted(
  state: LeaveLifecycleModel,
  { blockerStillBlocked }: { blockerStillBlocked: boolean },
): LeaveTransitionResult {
  const cleared = clearBypass({
    ...state,
    dialogOpen: false,
  })

  if (blockerStillBlocked) {
    const confirming: LeaveLifecycleModel = {
      ...withNextAttempt(cleared),
      phase: 'confirming',
      dialogOpen: true,
    }
    return { state: confirming, effects: {} }
  }

  const idle: LeaveLifecycleModel = {
    ...cleared,
    phase: 'idle',
  }

  return { state: idle, effects: {} }
}

export function leaveLifecycleOnUnmount(state: LeaveLifecycleModel): LeaveLifecycleModel {
  return clearBypass({
    ...state,
    phase: 'idle',
    dialogOpen: false,
  })
}

function clearBypass(state: LeaveLifecycleModel): LeaveLifecycleModel {
  if (state.armedBypassAttemptId === null) {
    return state
  }
  return { ...state, armedBypassAttemptId: null }
}

/** Same composed signal as the router guard — no second dirty authority. */
export function shouldPromptBeforeUnload({
  isDirty,
  pending,
  phase,
  hasArmedBypass,
}: {
  isDirty: boolean
  pending: boolean
  phase: LeaveLifecycleState
  hasArmedBypass: boolean
}): boolean {
  if (!isDirty && !pending) {
    return false
  }
  if (phase === 'discarding' || phase === 'trusted') {
    return false
  }
  if (hasArmedBypass) {
    return false
  }
  return true
}
