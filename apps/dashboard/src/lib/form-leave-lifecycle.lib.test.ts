import { describe, expect, it } from 'vitest'

import {
  createInitialLeaveLifecycleState,
  leaveLifecycleConsumeBypass,
  leaveLifecycleOnConfirmDiscard,
  leaveLifecycleOnDialogOpenChange,
  leaveLifecycleOnKeepEditing,
  leaveLifecycleOnProceedInterrupted,
  leaveLifecycleOnRouterBlocked,
  leaveLifecycleOnSettled,
  leaveLifecycleOnUnmount,
  leaveLifecycleRequest,
  leaveLifecycleRunTrusted,
  shouldPromptBeforeUnload,
} from './form-leave-lifecycle.lib'

describe('form-leave-lifecycle.lib', () => {
  it('starts idle with no dialog or bypass', () => {
    const state = createInitialLeaveLifecycleState()
    expect(state.phase).toBe('idle')
    expect(state.dialogOpen).toBe(false)
    expect(state.armedBypassAttemptId).toBeNull()
  })

  it('request on clean form runs immediately without opening dialog', () => {
    const result = leaveLifecycleRequest(createInitialLeaveLifecycleState(), { isDirty: false })
    expect(result.runContinuationImmediately).toBe(true)
    expect(result.state.phase).toBe('idle')
    expect(result.state.dialogOpen).toBe(false)
  })

  it('request on dirty form opens confirming once', () => {
    const first = leaveLifecycleRequest(createInitialLeaveLifecycleState(), { isDirty: true })
    expect(first.state.phase).toBe('confirming')
    expect(first.state.dialogOpen).toBe(true)
    expect(first.state.attemptId).toBe(1)

    const second = leaveLifecycleRequest(first.state, { isDirty: true })
    expect(second.state.phase).toBe('confirming')
    expect(second.state.attemptId).toBe(1)
  })

  it('router blocked while pending resets without dialog', () => {
    const confirming = leaveLifecycleRequest(createInitialLeaveLifecycleState(), {
      isDirty: true,
    }).state

    const result = leaveLifecycleOnRouterBlocked(confirming, { pending: true })
    expect(result.state.phase).toBe('idle')
    expect(result.state.dialogOpen).toBe(false)
    expect(result.effects.invokeBlockerReset).toBe(true)
  })

  it('keep editing moves confirming to idle and signals cancel + reset', () => {
    const confirming = leaveLifecycleRequest(createInitialLeaveLifecycleState(), {
      isDirty: true,
    }).state

    const result = leaveLifecycleOnKeepEditing(confirming)
    expect(result.state.phase).toBe('idle')
    expect(result.state.dialogOpen).toBe(false)
    expect(result.effects.invokeOnCancel).toBe(true)
    expect(result.effects.invokeBlockerReset).toBe(true)
  })

  it('dialog open change false while confirming cancels', () => {
    const confirming = leaveLifecycleRequest(createInitialLeaveLifecycleState(), {
      isDirty: true,
    }).state

    const result = leaveLifecycleOnDialogOpenChange(confirming, false)
    expect(result.state.phase).toBe('idle')
    expect(result.effects.invokeOnCancel).toBe(true)
    expect(result.effects.invokeBlockerReset).toBe(true)
  })

  it('dialog open change false during discarding is a no-op', () => {
    const confirming = leaveLifecycleRequest(createInitialLeaveLifecycleState(), {
      isDirty: true,
    }).state
    const discarding = leaveLifecycleOnConfirmDiscard(confirming).state

    const result = leaveLifecycleOnDialogOpenChange(discarding, false)
    expect(result.state).toBe(discarding)
    expect(result.effects).toEqual({})
  })

  it('dialog open change false during trusted is a no-op', () => {
    const trusted = leaveLifecycleRunTrusted(createInitialLeaveLifecycleState(), {
      bypassRouter: true,
    }).state

    const result = leaveLifecycleOnDialogOpenChange(trusted, false)
    expect(result.state).toBe(trusted)
    expect(result.effects).toEqual({})
  })

  it('confirm discard arms bypass, closes dialog, and runs continuation', () => {
    const confirming = leaveLifecycleRequest(createInitialLeaveLifecycleState(), {
      isDirty: true,
    }).state

    const result = leaveLifecycleOnConfirmDiscard(confirming)
    expect(result.state.phase).toBe('discarding')
    expect(result.state.dialogOpen).toBe(false)
    expect(result.state.armedBypassAttemptId).toBe(result.state.attemptId)
    expect(result.effects.invokeContinuation).toBe(true)
  })

  it('runTrusted arms bypass without opening dialog', () => {
    const result = leaveLifecycleRunTrusted(createInitialLeaveLifecycleState(), {
      bypassRouter: true,
    })
    expect(result.state.phase).toBe('trusted')
    expect(result.state.dialogOpen).toBe(false)
    expect(result.state.armedBypassAttemptId).toBe(result.state.attemptId)
  })

  it('runTrusted can skip router bypass', () => {
    const result = leaveLifecycleRunTrusted(createInitialLeaveLifecycleState(), {
      bypassRouter: false,
    })
    expect(result.state.armedBypassAttemptId).toBeNull()
  })

  it('consumeBypass allows one navigation only', () => {
    const armed = leaveLifecycleRunTrusted(createInitialLeaveLifecycleState(), {
      bypassRouter: true,
    }).state

    const first = leaveLifecycleConsumeBypass(armed)
    expect(first.consumed).toBe(true)
    expect(first.state.armedBypassAttemptId).toBeNull()

    const second = leaveLifecycleConsumeBypass(first.state)
    expect(second.consumed).toBe(false)
  })

  it('settlement clears bypass and returns to idle', () => {
    const armed = leaveLifecycleOnConfirmDiscard(
      leaveLifecycleRequest(createInitialLeaveLifecycleState(), { isDirty: true }).state,
    ).state

    const result = leaveLifecycleOnSettled(armed)
    expect(result.state.phase).toBe('idle')
    expect(result.state.armedBypassAttemptId).toBeNull()
  })

  it('interrupted proceed clears bypass and re-opens confirm when still blocked', () => {
    const discarding = leaveLifecycleOnConfirmDiscard(
      leaveLifecycleRequest(createInitialLeaveLifecycleState(), { isDirty: true }).state,
    ).state

    const result = leaveLifecycleOnProceedInterrupted(discarding, { blockerStillBlocked: true })
    expect(result.state.armedBypassAttemptId).toBeNull()
    expect(result.state.phase).toBe('confirming')
    expect(result.state.dialogOpen).toBe(true)
  })

  it('interrupted proceed clears bypass and stays idle when unblocked', () => {
    const discarding = leaveLifecycleOnConfirmDiscard(
      leaveLifecycleRequest(createInitialLeaveLifecycleState(), { isDirty: true }).state,
    ).state

    const result = leaveLifecycleOnProceedInterrupted(discarding, { blockerStillBlocked: false })
    expect(result.state.phase).toBe('idle')
    expect(result.state.armedBypassAttemptId).toBeNull()
    expect(result.state.dialogOpen).toBe(false)
  })

  it('unmount clears bypass', () => {
    const armed = leaveLifecycleRunTrusted(createInitialLeaveLifecycleState(), {
      bypassRouter: true,
    }).state

    const next = leaveLifecycleOnUnmount(armed)
    expect(next.armedBypassAttemptId).toBeNull()
    expect(next.phase).toBe('idle')
  })

  describe('shouldPromptBeforeUnload', () => {
    it('does not prompt when clean', () => {
      expect(
        shouldPromptBeforeUnload({
          isDirty: false,
          pending: false,
          phase: 'idle',
          hasArmedBypass: false,
        }),
      ).toBe(false)
    })

    it('prompts when dirty and idle', () => {
      expect(
        shouldPromptBeforeUnload({
          isDirty: true,
          pending: false,
          phase: 'idle',
          hasArmedBypass: false,
        }),
      ).toBe(true)
    })

    it('does not prompt during discarding or trusted', () => {
      expect(
        shouldPromptBeforeUnload({
          isDirty: true,
          pending: false,
          phase: 'discarding',
          hasArmedBypass: true,
        }),
      ).toBe(false)

      expect(
        shouldPromptBeforeUnload({
          isDirty: true,
          pending: false,
          phase: 'trusted',
          hasArmedBypass: true,
        }),
      ).toBe(false)
    })

    it('does not prompt when bypass is armed', () => {
      expect(
        shouldPromptBeforeUnload({
          isDirty: true,
          pending: false,
          phase: 'idle',
          hasArmedBypass: true,
        }),
      ).toBe(false)
    })

    it('prompts on pending without dirty', () => {
      expect(
        shouldPromptBeforeUnload({
          isDirty: false,
          pending: true,
          phase: 'idle',
          hasArmedBypass: false,
        }),
      ).toBe(true)
    })
  })
})
