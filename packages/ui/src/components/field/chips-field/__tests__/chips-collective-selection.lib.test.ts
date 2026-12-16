import { describe, expect, it } from 'vitest'

import {
  CHIPS_COLLECTIVE_VALUE,
  chipsCollectiveDisplayValue,
  chipsCollectivePersistedValue,
  chipsOptionsWithCollective,
} from '../chips-collective-selection.lib'

const OPTION_VALUES = ['attack', 'ability-check', 'saving-throw'] as const
const collective = { label: 'All D20 Tests' }

describe('chipsCollectiveDisplayValue', () => {
  it('returns persisted values when collective is absent', () => {
    expect(chipsCollectiveDisplayValue(['attack'], OPTION_VALUES)).toEqual(['attack'])
  })

  it('shows the collective chip when every option value is selected', () => {
    expect(chipsCollectiveDisplayValue([...OPTION_VALUES], OPTION_VALUES, collective)).toEqual([
      CHIPS_COLLECTIVE_VALUE,
    ])
  })

  it('shows partial selections without the collective token', () => {
    expect(chipsCollectiveDisplayValue(['attack'], OPTION_VALUES, collective)).toEqual(['attack'])
  })
})

describe('chipsCollectivePersistedValue', () => {
  it('expands collective selection to all option values', () => {
    expect(
      chipsCollectivePersistedValue([CHIPS_COLLECTIVE_VALUE], [], OPTION_VALUES, collective),
    ).toEqual([...OPTION_VALUES])
  })

  it('clears selection when collective is turned off after a full set', () => {
    expect(
      chipsCollectivePersistedValue([], [...OPTION_VALUES], OPTION_VALUES, collective),
    ).toEqual([])
  })

  it('never persists the collective token', () => {
    expect(
      chipsCollectivePersistedValue(
        ['attack', CHIPS_COLLECTIVE_VALUE],
        ['attack'],
        OPTION_VALUES,
        collective,
      ),
    ).toEqual([...OPTION_VALUES])
    expect(
      chipsCollectivePersistedValue(['attack'], ['attack'], OPTION_VALUES, collective),
    ).toEqual(['attack'])
  })
})

describe('chipsOptionsWithCollective', () => {
  it('appends a collective option when configured', () => {
    const base = [{ value: 'attack', label: 'Attack rolls' }]
    expect(chipsOptionsWithCollective(base, collective)).toEqual([
      { value: 'attack', label: 'Attack rolls' },
      { value: CHIPS_COLLECTIVE_VALUE, label: 'All D20 Tests' },
    ])
  })
})
