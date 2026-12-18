import { describe, expect, it } from 'vitest'

import { createContentFormPersistAttemptAuthority } from './content-form-persist-attempt-authority.lib'

describe('createContentFormPersistAttemptAuthority', () => {
  const attempt = { stamp: 0, attemptId: 2 }

  it('allows baseline when stamp drifted but attempt is still latest', () => {
    const persistSupersededRef = { current: false }
    const readCurrent = () => ({ stamp: 3, attemptId: 2 })
    const isAuthoritative = createContentFormPersistAttemptAuthority(
      attempt,
      readCurrent,
      persistSupersededRef,
    )
    expect(isAuthoritative()).toBe(true)
  })

  it('blocks baseline when a newer submit attempt started', () => {
    const persistSupersededRef = { current: false }
    const readCurrent = () => ({ stamp: 0, attemptId: 3 })
    const isAuthoritative = createContentFormPersistAttemptAuthority(
      attempt,
      readCurrent,
      persistSupersededRef,
    )
    expect(isAuthoritative()).toBe(false)
  })

  it('blocks baseline when the user superseded mid-persist', () => {
    const persistSupersededRef = { current: true }
    const readCurrent = () => ({ stamp: 0, attemptId: 2 })
    const isAuthoritative = createContentFormPersistAttemptAuthority(
      attempt,
      readCurrent,
      persistSupersededRef,
    )
    expect(isAuthoritative()).toBe(false)
  })
})
