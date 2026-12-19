import { describe, expectTypeOf, it } from 'vitest'

import type { ButtonProps } from '../button.client'
import type { ButtonVariant } from '../button.variants'

type ButtonVariantProp = ButtonProps['variant']

describe('button contract types', () => {
  it('requires an explicit variant union member', () => {
    expectTypeOf<ButtonVariantProp>().toEqualTypeOf<ButtonVariant>()
  })

  it('rejects legacy default variant literals', () => {
    expectTypeOf<'default'>().not.toEqualTypeOf<ButtonVariant>()
  })

  it('rejects legacy link variant literals', () => {
    expectTypeOf<'link'>().not.toEqualTypeOf<ButtonVariant>()
  })

  it('rejects legacy icon size literals', () => {
    expectTypeOf<'icon'>().not.toEqualTypeOf<NonNullable<ButtonProps['size']>>()
  })
})
