import { describe, expect, it } from 'vitest'
import type { FormItem } from '@rpg/ui/form'
import { disableFormItems as disableFormItemsFromUi } from '@rpg/ui/form'

import { disableFormItems } from './disable-form-items'

describe('disableFormItems', () => {
  it('disables nested dependent controllers and fields', () => {
    const items: FormItem[] = [
      {
        kind: 'dependent',
        controller: { type: 'switch', name: 'enabled', label: 'Enable' },
        dependents: {
          fields: [
            { type: 'text', name: 'formula', label: 'Formula' },
            {
              kind: 'group',
              heading: { label: 'Nested' },
              fields: [{ type: 'number', name: 'bonus', label: 'Bonus' }],
            },
          ],
        },
      },
    ]

    const [item] = disableFormItems(items, true)
    expect(item).toMatchObject({
      kind: 'dependent',
      controller: { type: 'switch', name: 'enabled', label: 'Enable', disabled: true },
      dependents: {
        fields: [
          { type: 'text', name: 'formula', label: 'Formula', disabled: true },
          {
            kind: 'group',
            heading: { label: 'Nested' },
            fields: [{ type: 'number', name: 'bonus', label: 'Bonus', disabled: true }],
          },
        ],
      },
    })
  })

  it('leaves items unchanged when disabled is false', () => {
    const items: FormItem[] = [{ type: 'text', name: 'name', label: 'Name' }]
    expect(disableFormItems(items, false)).toEqual(items)
  })

  it('matches UI disable semantics for array, slot, and display items', () => {
    const items: FormItem[] = [
      {
        kind: 'array',
        name: 'entries',
        heading: { label: 'Entries' },
        fields: [{ type: 'text', name: 'label', label: 'Label' }],
      },
      {
        kind: 'slot',
        composition: 'control',
        name: 'notes',
        heading: { label: 'Notes' },
        render: () => null,
      },
      {
        kind: 'display',
        id: 'preview',
        content: { variant: 'text', text: 'Read only' },
      },
    ]

    expect(disableFormItems(items, true)).toEqual(disableFormItemsFromUi(items))
    const [arrayItem, slotItem, displayItem] = disableFormItems(items, true)
    expect(arrayItem).toMatchObject({ kind: 'array', disabled: true })
    expect(slotItem).toMatchObject({ kind: 'slot', disabled: true })
    expect(displayItem).toEqual(items[2])
  })
})
