import { describe, expectTypeOf, it } from 'vitest'

import type { FieldDynamicHint } from './field-dynamic.types'
import type {
  ControlSlotConfig,
  ControlSlotHeading,
  GroupSlotHeading,
  SlotConfig,
} from './form-item.types'

describe('SlotConfig', () => {
  it('requires an explicit composition discriminator', () => {
    expectTypeOf<SlotConfig>().toMatchTypeOf<{ composition: string }>()
  })
})

describe('slot heading hint narrowing', () => {
  it('accepts control-slot heading hints with text and position', () => {
    expectTypeOf<{
      label: string
      hint: { text: string; position: 'below-control' }
    }>().toMatchTypeOf<ControlSlotHeading>()

    const config: ControlSlotConfig = {
      kind: 'slot',
      composition: 'control',
      name: 'frequencyOptional',
      heading: {
        label: 'Optional',
        hint: { text: 'Static hint copy.', position: 'below-label' },
      },
      render: () => null,
    }
    expectTypeOf(config).toMatchTypeOf<ControlSlotConfig>()
  })

  it('rejects control-slot heading hints with resolve or icon', () => {
    type ResolveHint = {
      label: string
      hint: { text: string; resolve: FieldDynamicHint }
    }
    expectTypeOf<ResolveHint>().not.toMatchTypeOf<ControlSlotHeading>()

    type IconHint = { label: string; hint: { text: string; icon: 'info' } }
    expectTypeOf<IconHint>().not.toMatchTypeOf<ControlSlotHeading>()
  })

  it('rejects group-slot heading hint objects', () => {
    expectTypeOf<{ label: string; hint: { text: string } }>().not.toMatchTypeOf<GroupSlotHeading>()
    expectTypeOf<{ label: string; hint: string }>().toMatchTypeOf<GroupSlotHeading>()
  })
})
