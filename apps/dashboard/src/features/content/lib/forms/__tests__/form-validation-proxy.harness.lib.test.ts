import { afterEach, describe, expect, it, vi } from 'vitest'

import { probeFormValidationProxy } from './form-validation-proxy.harness.lib'

describe('probeFormValidationProxy', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('requires both /api/health and /app/', async () => {
    const seen: string[] = []
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input)
        seen.push(url)
        if (url.endsWith('/api/health')) {
          return new Response('ok', { status: 200 })
        }
        if (url.endsWith('/app/')) {
          return new Response('ok', { status: 200 })
        }
        return new Response('missing', { status: 404 })
      }),
    )

    await expect(
      probeFormValidationProxy('http://127.0.0.1:8080', { timeoutMs: 1000 }),
    ).resolves.toBe(true)
    expect(seen).toContain('http://127.0.0.1:8080/api/health')
    expect(seen).toContain('http://127.0.0.1:8080/app/')
  })

  it('returns false when /app/ is not ready', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input)
        if (url.endsWith('/api/health')) {
          return new Response('ok', { status: 200 })
        }
        return new Response('service unavailable', { status: 503 })
      }),
    )

    await expect(
      probeFormValidationProxy('http://127.0.0.1:8080', { timeoutMs: 1000 }),
    ).resolves.toBe(false)
  })
})
