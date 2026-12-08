import { describe, expectTypeOf, it } from 'vitest'

import type {
  FieldsetLegendChromeProps,
  FieldsetLegendHeaderCompositionProps,
  FieldsetLegendNamingProps,
} from './fieldset-legend-header-composition.client'
import type {
  FormSectionHeaderProps,
  FormSectionLegendNamingProps,
} from './form-section-header.client'

describe('fieldset legend API guards', () => {
  it('omits hint and action from legend naming header props', () => {
    expectTypeOf<FormSectionLegendNamingProps>().toMatchTypeOf<{
      label: string
      headingScale: FormSectionHeaderProps['headingScale']
    }>()
    expectTypeOf<FormSectionLegendNamingProps['hint']>().toEqualTypeOf<undefined>()
    expectTypeOf<FormSectionLegendNamingProps['action']>().toEqualTypeOf<undefined>()
  })

  it('splits structural legend composition into naming and chrome props', () => {
    expectTypeOf<FieldsetLegendHeaderCompositionProps>().toEqualTypeOf<
      FieldsetLegendNamingProps & FieldsetLegendChromeProps
    >()
    expectTypeOf<keyof FieldsetLegendNamingProps>()
      .extract<'hint' | 'action'>()
      .toEqualTypeOf<never>()
    expectTypeOf<keyof FieldsetLegendChromeProps>()
      .extract<'hint' | 'action'>()
      .toEqualTypeOf<'hint' | 'action'>()
  })
})
