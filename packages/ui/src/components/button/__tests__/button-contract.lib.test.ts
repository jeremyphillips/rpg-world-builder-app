import { describe, expect, it } from 'vitest'

import {
  assertButtonAppearance,
  ButtonContractError,
  resolveEffectiveButtonSize,
} from '../button-contract.lib'
import { buttonVariants } from '../button.variants'

describe('button contract', () => {
  it('rejects omitted variant at the resolver boundary (BC-001)', () => {
    expect(() => buttonVariants({ variant: undefined as unknown as 'primary' })).toThrow(
      ButtonContractError,
    )
    expect(() => assertButtonAppearance(undefined)).toThrow(/variant is required/)
    expect(() => assertButtonAppearance(null)).toThrow(/variant is required/)
  })

  it('rejects unknown appearances without coercing to primary', () => {
    expect(() => assertButtonAppearance('link')).toThrow(/unsupported variant/)
    expect(() => assertButtonAppearance('default')).toThrow(/unsupported variant/)
  })

  it('defaults omitted labeled size to md', () => {
    expect(resolveEffectiveButtonSize()).toBe('md')
    expect(buttonVariants({ variant: 'outline' })).toContain('ui-button--md')
  })
})
