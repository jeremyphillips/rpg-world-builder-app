import { describe, expect, it } from 'vitest'

import { buttonDropdownLeafDisplayName } from '../button-dropdown.lib'
import { resolveButtonDropdownDisplayItems } from '../button-dropdown-tree.lib'
import type { ButtonDropdownItem } from '../button-dropdown.types'
import { isButtonDropdownFamilyItem } from '../button-dropdown.types'

const groups = [{ id: 'templates', label: 'Templates' }]

const amphibiousFamilyMenu: ButtonDropdownItem[] = [
  {
    kind: 'family',
    id: 'family-nav:amphibiousness',
    label: 'Amphibiousness',
    groupId: 'templates',
    children: [
      {
        kind: 'leaf',
        id: 'family:amphibiousness:generic',
        label: 'Custom configuration',
        groupId: 'templates',
      },
      {
        kind: 'leaf',
        id: 'family:amphibiousness:preset:amphibious',
        label: 'Amphibious',
        groupId: 'templates',
      },
      {
        kind: 'leaf',
        id: 'family:amphibiousness:preset:limited-amphibiousness',
        label: 'Limited Amphibiousness',
        groupId: 'templates',
      },
    ],
  },
]

const breathWeaponFamilyMenu: ButtonDropdownItem[] = [
  {
    kind: 'family',
    id: 'family-nav:breath-weapon',
    label: 'Breath Weapon',
    groupId: 'structured',
    children: [
      {
        kind: 'leaf',
        id: 'family:breath-weapon:generic',
        label: 'Custom configuration',
        groupId: 'structured',
      },
      {
        kind: 'leaf',
        id: 'family:breath-weapon:preset:fire-breath',
        label: 'Fire Breath',
        groupId: 'structured',
      },
      {
        kind: 'leaf',
        id: 'family:breath-weapon:preset:lightning-breath',
        label: 'Lightning Breath',
        groupId: 'structured',
      },
    ],
  },
]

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
        externalLabel: 'Light Sensitivity',
        searchTerms: ['Custom configuration'],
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
  it('returns a single leaf for an exact Amphibious preset query', () => {
    const { displayItems, searchGroupedByFamily } = resolveButtonDropdownDisplayItems({
      items: amphibiousFamilyMenu,
      groups,
      query: 'Amphibious',
      familyNavId: undefined,
      searchActive: true,
    })
    expect(searchGroupedByFamily).toBe(false)
    expect(displayItems).toHaveLength(1)
    expect(displayItems[0]?.id).toBe('family:amphibiousness:preset:amphibious')
  })

  it('returns every breath weapon child for an exact family label query', () => {
    const { displayItems, searchGroupedByFamily } = resolveButtonDropdownDisplayItems({
      items: breathWeaponFamilyMenu,
      groups: [{ id: 'structured', label: 'Structured actions' }],
      query: 'Breath Weapon',
      familyNavId: undefined,
      searchActive: true,
    })
    expect(searchGroupedByFamily).toBe(true)
    expect(displayItems.map((item) => item.id)).toEqual(
      expect.arrayContaining([
        'family:breath-weapon:generic',
        'family:breath-weapon:preset:fire-breath',
        'family:breath-weapon:preset:lightning-breath',
      ]),
    )
    expect(displayItems).toHaveLength(3)
  })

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
    })
    expect(displayItems[0]).not.toHaveProperty('classification', 'Light Sensitivity')
  })

  it('includes every child when the query exactly matches the family label', () => {
    const { displayItems, searchGroupedByFamily } = resolveButtonDropdownDisplayItems({
      items: familyMenu,
      groups,
      query: 'Light Sensitivity',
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
    const firstHit = displayItems[0]
    expect(firstHit?.id).toBe('family:light-sensitivity:preset:light-sensitivity')
    expect(
      !firstHit || isButtonDropdownFamilyItem(firstHit) ? undefined : firstHit.searchFamilyLabel,
    ).toBe('Light Sensitivity')
  })

  it('does not collapse a partial family label match into all children', () => {
    const { displayItems, searchGroupedByFamily } = resolveButtonDropdownDisplayItems({
      items: familyMenu,
      groups,
      query: 'light sens',
      familyNavId: undefined,
      searchActive: true,
    })
    expect(searchGroupedByFamily).toBe(false)
    expect(displayItems.length).toBeLessThan(3)
  })

  it('prefers exact family label over exact preset when both match', () => {
    const { displayItems, searchGroupedByFamily } = resolveButtonDropdownDisplayItems({
      items: familyMenu,
      groups,
      query: 'Light Sensitivity',
      familyNavId: undefined,
      searchActive: true,
    })
    expect(searchGroupedByFamily).toBe(true)
    expect(displayItems.length).toBeGreaterThan(1)
  })

  it('finds the generic child by custom configuration search terms', () => {
    const { displayItems } = resolveButtonDropdownDisplayItems({
      items: familyMenu,
      groups,
      query: 'Custom configuration',
      familyNavId: undefined,
      searchActive: true,
    })
    expect(displayItems.some((item) => item.id === 'family:light-sensitivity:generic')).toBe(true)
    const genericHit = displayItems.find(
      (item) => !isButtonDropdownFamilyItem(item) && item.id === 'family:light-sensitivity:generic',
    )
    expect(genericHit).toMatchObject({
      label: 'Custom configuration',
      externalLabel: 'Light Sensitivity',
    })
    if (!genericHit || isButtonDropdownFamilyItem(genericHit)) {
      throw new Error('expected generic leaf hit')
    }
    expect(buttonDropdownLeafDisplayName(genericHit, 'external')).toBe('Light Sensitivity')
    expect(buttonDropdownLeafDisplayName(genericHit, 'drillDown')).toBe('Custom configuration')
  })

  it('keeps disabled search hits disabled with the drill-down reason', () => {
    const disabledMenu: ButtonDropdownItem[] = [
      {
        kind: 'leaf',
        id: 'preset:flyby',
        label: 'Flyby',
        groupId: 'combat',
        disabled: true,
        disabledReason: 'Only one Flyby is allowed.',
      },
    ]
    const { displayItems } = resolveButtonDropdownDisplayItems({
      items: disabledMenu,
      groups: [{ id: 'combat', label: 'Combat' }],
      query: 'flyby',
      familyNavId: undefined,
      searchActive: true,
    })
    expect(displayItems[0]).toMatchObject({
      id: 'preset:flyby',
      disabled: true,
      disabledReason: 'Only one Flyby is allowed.',
    })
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
