import { describe, expect, it } from 'vitest'

import type { ChoiceSet } from '@rpg/contracts'

import { resolveQuickNpcEquipmentCategoryStatus } from './quick-npc-starting-equipment.lib'

function equipmentChoiceSet(overrides: Partial<ChoiceSet> = {}): ChoiceSet {
  return {
    id: 'fighter-package',
    sourceType: 'class',
    sourceId: 'fighter',
    choiceType: 'equipment',
    label: 'Starting equipment',
    min: 1,
    max: 1,
    required: true,
    completion: 'strict',
    options: [
      { id: 'package-a', label: 'Package A' },
      { id: 'package-b', label: 'Package B' },
    ],
    ...overrides,
  } as ChoiceSet
}

describe('resolveQuickNpcEquipmentCategoryStatus', () => {
  it('is none when there are no required equipment choice sets', () => {
    expect(
      resolveQuickNpcEquipmentCategoryStatus({
        choiceSets: [],
        draftSelections: {},
        overrides: {},
      }),
    ).toBe('none')
  })

  it('is none when equipment choice sets are optional', () => {
    expect(
      resolveQuickNpcEquipmentCategoryStatus({
        choiceSets: [equipmentChoiceSet({ completion: 'optional', required: false, min: 0 })],
        draftSelections: {},
        overrides: {},
      }),
    ).toBe('none')
  })

  it('stays incomplete until a required package is filled', () => {
    const choiceSet = equipmentChoiceSet()
    expect(
      resolveQuickNpcEquipmentCategoryStatus({
        choiceSets: [choiceSet],
        draftSelections: {},
        overrides: {},
      }),
    ).toBe('incomplete')
    expect(
      resolveQuickNpcEquipmentCategoryStatus({
        choiceSets: [choiceSet],
        draftSelections: { 'fighter-package': ['package-a'] },
        overrides: {},
      }),
    ).toBe('complete')
  })

  it('prefers overrides over draft selections', () => {
    const choiceSet = equipmentChoiceSet()
    expect(
      resolveQuickNpcEquipmentCategoryStatus({
        choiceSets: [choiceSet],
        draftSelections: { 'fighter-package': ['package-a'] },
        overrides: { 'fighter-package': [] },
      }),
    ).toBe('incomplete')
  })

  it('stays incomplete when stale selections inflate raw length but quota is unmet', () => {
    const choiceSet = equipmentChoiceSet({ min: 1, max: 2 })
    expect(
      resolveQuickNpcEquipmentCategoryStatus({
        choiceSets: [choiceSet],
        draftSelections: { 'fighter-package': ['package-a', 'removed-package'] },
        overrides: {},
      }),
    ).toBe('incomplete')
  })
})