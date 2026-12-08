import { describe, expectTypeOf, it } from 'vitest'

import type { SlotConfig } from './form-item.types'

describe('SlotConfig', () => {
  it('requires an explicit composition discriminator', () => {
    expectTypeOf<SlotConfig>().toMatchTypeOf<{ composition: string }>()
  })
})
