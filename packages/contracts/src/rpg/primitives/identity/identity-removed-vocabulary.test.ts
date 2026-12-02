import { describe, expect, it } from 'vitest'

import * as identityPrimitiveExports from './index'

const removedIdentityResolutionSymbols = [
  'IdentityResolution',
  'identityResolved',
  'isResolvedIdentity',
] as const

describe('removed IdentityResolution vocabulary', () => {
  it.each(removedIdentityResolutionSymbols)(
    'does not export %s from primitives/identity',
    (symbol) => {
      expect(
        Object.prototype.hasOwnProperty.call(identityPrimitiveExports, symbol),
        `${symbol} must stay deleted — use ResolvedDisplayName instead`,
      ).toBe(false)
    },
  )
})
