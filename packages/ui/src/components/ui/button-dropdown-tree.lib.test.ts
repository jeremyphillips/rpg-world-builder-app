import { describe, expect, it } from 'vitest'

import { resolveButtonDropdownDisplayItems } from './button-dropdown-tree.lib'
import type { ButtonDropdownItem } from './button-dropdown.types'

const groups = [{ id: 'templates', label: 'Templates' }]

const familyMenu: ButtonDropdownItem[] = [
  {
    kind: 'family',
    id: 'family-nav:light-sensitivity',
    label: 'Light Sensitivity',
    groupId: 'templates',
    children: [
      {
        kind: 'leaf',
        id: 'family:light-sensitivity:generic',
        label: 'Custom configuration',
        groupId: 'templates',
      },
      {
        kind: 'leaf',
        id: 'family:light-sensitivity:preset:light-sensitivity',
        label: 'Light Sensitivity',
        groupId: 'templates',
      },
      {
        kind: 'leaf',
        id: 'family:light-sensitivity:preset:sunlight-sensitivity',
        label: 'Sunlight Sensitivity',
        groupId: 'templates',
      },
    ],
  },
]

describe('button-dropdown-tree.lib', () => {
  it('returns a single leaf for an exact preset-name query', () => {
    const { displayItems } = resolveButtonDropdownDisplayItems({
      items: familyMenu,
      groups,
      query: 'Sunlight Sensitivity',
      familyNavId: undefined,
      searchActive: true,
    })
    expect(displayItems).toHaveLength(1)
    expect(displayItems[0]).toMatchObject({
      id: 'family:light-sensitivity:preset:sunlight-sensitivity',
      classification: 'Light Sensitivity',
    })
  })

  it('includes every child when the query matches the family label', () => {
    const { displayItems, searchGroupedByFamily } = resolveButtonDropdownDisplayItems({
      items: familyMenu,
      groups,
      query: 'light sens',
      familyNavId: undefined,
      searchActive: true,
    })
    expect(searchGroupedByFamily).toBe(true)
    expect(displayItems.map((item) => item.id)).toEqual(
      expect.arrayContaining([
        'family:light-sensitivity:generic',
        'family:light-sensitivity:preset:light-sensitivity',
        'family:light-sensitivity:preset:sunlight-sensitivity',
      ]),
    )
  })

  it('scopes search to family children when started inside a family', () => {
    const scoped = resolveButtonDropdownDisplayItems({
      items: familyMenu,
      groups,
      query: 'sun',
      familyNavId: 'family-nav:light-sensitivity',
      searchActive: true,
    })
    expect(scoped.displayItems.map((item) => item.id)).toEqual([
      'family:light-sensitivity:preset:sunlight-sensitivity',
    ])

    const restored = resolveButtonDropdownDisplayItems({
      items: familyMenu,
      groups,
      query: '',
      familyNavId: 'family-nav:light-sensitivity',
      searchActive: false,
    })
    expect(restored.displayItems).toHaveLength(3)
  })
})