import { describe, expect, it } from 'vitest'

import {
  assertResolvedContractsAliasParity,
  collectTypeScriptResolvedImportViolations,
} from './test/mechanics-typescript-resolve.harness'

describe('resolved mechanics typescript import graph (contracts)', () => {
  it('resolves contracts public alias imports to non-private modules', () => {
    const violations = collectTypeScriptResolvedImportViolations('contracts', [
      'src/rpg/content/index.ts',
      'src/rpg/runtime/index.ts',
      'src/rpg/content/lib/resolution/envelope-save/save-targeting-binding.ts',
    ])
    expect(violations).toEqual([])
  })

  it('keeps contracts package alias paths aligned with the contracts package root', () => {
    expect(assertResolvedContractsAliasParity('contracts')).toEqual([])
  })
})
