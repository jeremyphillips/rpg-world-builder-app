import { describe, expect, it } from 'vitest'

import { buttonVariants } from '../button.variants'
import { ButtonContractError } from '../button-contract.lib'
import { resolveButtonAppearance } from '../resolve-button-appearance'

describe('resolveButtonAppearance', () => {
  it('matches buttonVariants for non-text variants', () => {
    expect(resolveButtonAppearance({ variant: 'outline', size: 'sm' })).toBe(
      buttonVariants({ variant: 'outline', size: 'sm' }),
    )
  })

  it('adds standalone text-action classes for variant text beyond buttonVariants', () => {
    const textOnly = buttonVariants({ variant: 'text', size: 'sm' })
    const full = resolveButtonAppearance({ variant: 'text', size: 'sm', tone: 'danger' })
    expect(full).toContain('text-destructive')
    expect(full).toContain('text-action-standalone')
    expect(full).not.toBe(textOnly)
  })

  it('merges allowed layout className', () => {
    expect(resolveButtonAppearance({ variant: 'primary', className: 'mt-2 shrink-0' })).toContain(
      'mt-2 shrink-0',
    )
    expect(resolveButtonAppearance({ variant: 'primary', className: 'mt-2 shrink-0' })).toContain(
      'ui-button',
    )
  })

  it('rejects absent variant (BC-001)', () => {
    expect(() => resolveButtonAppearance({ variant: undefined as unknown as 'primary' })).toThrow(
      ButtonContractError,
    )
  })

  it('rejects consumer chrome overrides', () => {
    expect(() =>
      resolveButtonAppearance({ variant: 'primary', className: 'h-auto px-0 text-primary' }),
    ).toThrow(ButtonContractError)
  })
})
