import { describe, expectTypeOf, it } from 'vitest'

import { fieldStackRhythmVariants } from '../field.variants'

describe('fieldStackRhythmVariants', () => {
  it('requires an explicit rhythm argument', () => {
    expectTypeOf(fieldStackRhythmVariants)
      .parameter(0)
      .toMatchTypeOf<{ rhythm: 'compact' | 'comfortable' }>()
    // @ts-expect-error rhythm is required — stacks must read density, not imply a default
    fieldStackRhythmVariants({})
  })
})
