import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  importWithDevFetchRetry,
  isRecoverableDynamicImportError,
  LAZY_ROUTE_DEV_FETCH_RETRY_ATTEMPTS,
} from './lazy-routes-import-retry.lib'

describe('isRecoverableDynamicImportError', () => {
  it.each([
    'Failed to fetch dynamically imported module',
    'Importing a module script failed',
    'error dynamically imported module',
  ])('returns true for recoverable import errors (%s)', (message) => {
    expect(isRecoverableDynamicImportError(new Error(message))).toBe(true)
  })

  it('returns false for unrelated errors', () => {
    expect(isRecoverableDynamicImportError(new Error('Chunk load timeout'))).toBe(false)
    expect(isRecoverableDynamicImportError('string')).toBe(false)
  })
})

describe('importWithDevFetchRetry', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('retries recoverable dev import failures before succeeding', async () => {
    const importFn = vi
      .fn<() => Promise<{ ok: true }>>()
      .mockRejectedValueOnce(new Error('Failed to fetch dynamically imported module'))
      .mockRejectedValueOnce(new Error('Importing a module script failed'))
      .mockResolvedValueOnce({ ok: true })

    const resultPromise = importWithDevFetchRetry(importFn, { dev: true })

    await vi.runAllTimersAsync()
    await expect(resultPromise).resolves.toEqual({ ok: true })
    expect(importFn).toHaveBeenCalledTimes(3)
  })

  it('does not retry when dev mode is off', async () => {
    const importFn = vi
      .fn<() => Promise<{ ok: true }>>()
      .mockRejectedValueOnce(new Error('Failed to fetch dynamically imported module'))

    await expect(importWithDevFetchRetry(importFn, { dev: false })).rejects.toThrow(
      'Failed to fetch dynamically imported module',
    )
    expect(importFn).toHaveBeenCalledTimes(1)
  })

  it('throws after exhausting dev retries', async () => {
    const importFn = vi
      .fn<() => Promise<{ ok: true }>>()
      .mockRejectedValue(new Error('Failed to fetch dynamically imported module'))

    const resultPromise = importWithDevFetchRetry(importFn, { dev: true })
    const rejected = expect(resultPromise).rejects.toThrow(
      'Failed to fetch dynamically imported module',
    )

    await vi.runAllTimersAsync()
    await rejected
    expect(importFn).toHaveBeenCalledTimes(LAZY_ROUTE_DEV_FETCH_RETRY_ATTEMPTS)
  })
})
