import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

import { collectClientCsrfViolations, findCsrfFixtureViolation } from './client-csrf.guard.lib.mjs'

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..')

describe('client CSRF guard', () => {
  it('requires CSRF on state-changing client helpers', () => {
    expect(collectClientCsrfViolations(repoRoot)).toEqual([])
  })

  it('flags a mutating fetch fixture that omits CSRF', () => {
    expect(
      findCsrfFixtureViolation(`
        await fetch('/api/thing', { method: 'POST', credentials: 'include' })
      `),
    ).toBe(true)
  })
})
