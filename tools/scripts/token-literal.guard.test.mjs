import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

import {
  collectTokenLiteralViolations,
  lineHasBannedTokenLiteral,
} from './token-literal.guard.lib.mjs'

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..')

describe('token literal guard', () => {
  it('keeps production UI free of hardcoded colors and font sizes', () => {
    expect(collectTokenLiteralViolations(repoRoot)).toEqual([])
  })

  it('flags a hardcoded hex fixture', () => {
    expect(
      lineHasBannedTokenLiteral('const color = "#ff00aa"', 'apps/dashboard/src/example.tsx'),
    ).toBe(true)
  })
})
