import { describe, expect, it } from 'vitest'

import type { ChoiceSet } from '@rpg/contracts'

import {
  formatChoiceSetDrawerTriggerLabel,
  formatSelectionCounter,
  isChoiceSetAtCapacity,
  isChoiceSetFull,
  isChoiceSetOverSelected,
  isChoiceSetSelectionFull,
  isChoiceSetSelectionOverSelected,
  shouldShowSelectionFullNotice,
} from './selection-counter.lib'

const cantripChoiceSet = {
  choiceType: 'cantrip',
  label: 'Cantrips',
  max: 3,
} as ChoiceSet

describe('selection-counter.lib', () => {
  it('formats selection counters and full/over-selected state', () => {
    expect(formatSelectionCounter(2, 3)).toBe('Selected: 2 / 3')
    expect(isChoiceSetFull(2, 3)).toBe(false)
    expect(isChoiceSetFull(3, 3)).toBe(true)
    expect(isChoiceSetOverSelected(4, 3)).toBe(true)
    expect(isChoiceSetAtCapacity(2, 2)).toBe(true)
    expect(isChoiceSetAtCapacity(3, 2)).toBe(false)
  })

  it('returns Add labels before the ChoiceSet is full', () => {
    expect(formatChoiceSetDrawerTriggerLabel(cantripChoiceSet, { selectedCount: 1, max: 3 })).toBe(
      'Add cantrip',
    )
    expect(
      formatChoiceSetDrawerTriggerLabel(
        { choiceType: 'skillProficiency', label: 'Rogue Skills', max: 4 } as ChoiceSet,
        { selectedCount: 2, max: 4 },
      ),
    ).toBe('Add skill proficiency')
  })

  it('returns manage labels when the ChoiceSet is full', () => {
    expect(formatChoiceSetDrawerTriggerLabel(cantripChoiceSet, { selectedCount: 3, max: 3 })).toBe(
      'Manage cantrips',
    )
    expect(
      formatChoiceSetDrawerTriggerLabel(
        { choiceType: 'skillProficiency', label: 'Rogue Skills', max: 4 } as ChoiceSet,
        { selectedCount: 4, max: 4 },
      ),
    ).toBe('Edit')
    expect(
      formatChoiceSetDrawerTriggerLabel(
        { choiceType: 'spell', label: 'Prepared Spells', max: 4 } as ChoiceSet,
        { selectedCount: 4, max: 4 },
      ),
    ).toBe('Manage spells')
  })

  it('derives full and over-selected from valid choice-set status, not raw length', () => {
    const choiceSet = {
      id: 'class:fixture:skills',
      sourceType: 'class',
      sourceId: 'fixture',
      choiceType: 'skillProficiency',
      label: 'Skills',
      min: 2,
      max: 2,
      options: [
        { id: 'a', label: 'A' },
        { id: 'b', label: 'B' },
      ],
      required: true,
    } as ChoiceSet

    expect(isChoiceSetSelectionFull(choiceSet, ['a', 'stale'])).toBe(false)
    expect(isChoiceSetSelectionFull(choiceSet, ['a', 'b'])).toBe(true)
    expect(isChoiceSetSelectionOverSelected(choiceSet, ['a', 'b', 'stale'])).toBe(true)
  })

  it('shows selection full for proficiencies but not spells when the choice set is full', () => {
    const skillChoiceSet = {
      choiceType: 'skillProficiency',
      label: 'Rogue Skills',
      max: 2,
    } as ChoiceSet

    expect(shouldShowSelectionFullNotice(skillChoiceSet, true)).toBe(true)
    expect(shouldShowSelectionFullNotice(cantripChoiceSet, true)).toBe(false)
  })
})
