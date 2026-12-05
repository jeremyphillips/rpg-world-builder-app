import { describe, expect, it } from 'vitest'

import { NEUTRAL_OPTION_RECOMMENDATION } from '@rpg/contracts'

import {
  proficiencyPickerAcrobaticsOptionId,
  proficiencyPickerItemsFixture,
  proficiencyPickerOpenItemsFixture,
  proficiencyPickerPerceptionOptionId,
  proficiencyPickerSkillChoiceSetFixture,
  proficiencyPickerStealthOptionId,
} from './proficiency-picker-drawer.fixtures'
import {
  formatProficiencyPickerDrawerDescription,
  formatProficiencyPickerDrawerTitle,
  formatProficiencyPickerSearchPlaceholder,
  filterAndSortProficiencyPickerItems,
  getProficiencyPickerDisabledNote,
  isProficiencyPickerRowDimmed,
  resolveProficiencyPickerEmptyStateKind,
  resolveProficiencyPickerEmptyStateMessage,
  PROFICIENCY_PICKER_VIEW_DEFAULTS,
} from './proficiency-picker-drawer.lib'
import {
  PROFICIENCY_PICKER_NO_OPTIONS_MESSAGE,
  PROFICIENCY_PICKER_SELECTION_FULL_MESSAGE,
  PROFICIENCY_PICKER_SORT_BEST_MATCH,
  PROFICIENCY_PICKER_SORT_NAME_ASC,
} from './proficiency-picker-drawer.types'
import type { ProficiencyPickerItem } from '@rpg/contracts'

describe('proficiency-picker-drawer.lib', () => {
  it('uses quota remaining for required picks and capacity when quota is met', () => {
    const minOneMaxTwo = {
      ...proficiencyPickerSkillChoiceSetFixture,
      min: 1,
      max: 2,
    }

    expect(
      formatProficiencyPickerDrawerDescription(minOneMaxTwo, [proficiencyPickerStealthOptionId]),
    ).toBe('Selected 1 of 2. Choose 1 more.')
  })

  it('formats drawer title, description, and search placeholder from the ChoiceSet', () => {
    expect(formatProficiencyPickerDrawerTitle(proficiencyPickerSkillChoiceSetFixture)).toBe(
      'Choose skill proficiency',
    )
    expect(
      formatProficiencyPickerDrawerDescription(proficiencyPickerSkillChoiceSetFixture, [
        proficiencyPickerStealthOptionId,
        proficiencyPickerAcrobaticsOptionId,
      ]),
    ).toBe('Selected 2 of 2. Remove a selection to choose another.')
    expect(
      formatProficiencyPickerDrawerDescription(proficiencyPickerSkillChoiceSetFixture, [
        proficiencyPickerStealthOptionId,
      ]),
    ).toBe('Selected 1 of 2. Choose 1 more.')
    expect(formatProficiencyPickerSearchPlaceholder(proficiencyPickerSkillChoiceSetFixture)).toBe(
      'Search skills…',
    )
  })

  it('resolves empty-state kinds for no options and selection full', () => {
    expect(
      resolveProficiencyPickerEmptyStateKind(0, proficiencyPickerSkillChoiceSetFixture, []),
    ).toBe('no-options')
    expect(
      resolveProficiencyPickerEmptyStateKind(0, proficiencyPickerSkillChoiceSetFixture, [
        proficiencyPickerStealthOptionId,
        proficiencyPickerAcrobaticsOptionId,
      ]),
    ).toBe('selection-full')
    expect(resolveProficiencyPickerEmptyStateMessage('no-options')).toBe(
      PROFICIENCY_PICKER_NO_OPTIONS_MESSAGE,
    )
    expect(resolveProficiencyPickerEmptyStateMessage('selection-full')).toBe(
      PROFICIENCY_PICKER_SELECTION_FULL_MESSAGE,
    )
  })

  it('dims only unselected rows that cannot be selected', () => {
    const selected = proficiencyPickerItemsFixture.find(
      (item) => item.optionId === proficiencyPickerStealthOptionId,
    )!
    const blocked = proficiencyPickerItemsFixture.find(
      (item) => item.optionId === proficiencyPickerPerceptionOptionId,
    )!

    expect(isProficiencyPickerRowDimmed(selected)).toBe(false)
    expect(isProficiencyPickerRowDimmed(blocked)).toBe(true)
    expect(getProficiencyPickerDisabledNote(blocked)).toBe('Selection full')
  })

  it('keeps open picker rows selectable', () => {
    const item = proficiencyPickerOpenItemsFixture[0]!
    expect(isProficiencyPickerRowDimmed(item)).toBe(false)
    expect(getProficiencyPickerDisabledNote(item)).toBeUndefined()
  })

  it('sorts best_match by recommendation instead of name only', () => {
    const selectable: ProficiencyPickerItem = {
      optionId: 'alpha',
      label: 'Alpha',
      state: {
        isAvailable: true,
        disabledReasons: [],
        isRecommended: false,
        recommendation: NEUTRAL_OPTION_RECOMMENDATION,
        canSelect: true,
        isAlreadySelected: false,
        isAlreadyGranted: false,
        isSelectionFull: false,
      },
    }
    const recommended: ProficiencyPickerItem = {
      optionId: 'zulu',
      label: 'Zulu',
      state: {
        isAvailable: true,
        disabledReasons: [],
        isRecommended: true,
        recommendation: { strength: 'strong', signals: [] },
        canSelect: true,
        isAlreadySelected: false,
        isAlreadyGranted: false,
        isSelectionFull: false,
      },
    }

    expect(
      filterAndSortProficiencyPickerItems([selectable, recommended], {
        searchQuery: '',
        sortMode: PROFICIENCY_PICKER_SORT_BEST_MATCH,
      }).map((item) => item.label),
    ).toEqual(['Zulu', 'Alpha'])
  })

  it('uses alphabetical order as the primary key for name sort modes', () => {
    const selectable: ProficiencyPickerItem = {
      optionId: 'zulu',
      label: 'Zulu',
      state: {
        isAvailable: true,
        disabledReasons: [],
        isRecommended: true,
        recommendation: { strength: 'strong', signals: [] },
        canSelect: true,
        isAlreadySelected: false,
        isAlreadyGranted: false,
        isSelectionFull: false,
      },
    }
    const peer: ProficiencyPickerItem = {
      optionId: 'alpha',
      label: 'Alpha',
      state: {
        isAvailable: true,
        disabledReasons: [],
        isRecommended: false,
        recommendation: NEUTRAL_OPTION_RECOMMENDATION,
        canSelect: true,
        isAlreadySelected: false,
        isAlreadyGranted: false,
        isSelectionFull: false,
      },
    }

    expect(
      filterAndSortProficiencyPickerItems([selectable, peer], {
        searchQuery: '',
        sortMode: PROFICIENCY_PICKER_SORT_NAME_ASC,
      }).map((item) => item.label),
    ).toEqual(['Alpha', 'Zulu'])
  })

  it('sorts a compatible-only set under the default Best match mode', () => {
    const neutral = proficiencyRow('Alpha', 'neutral')
    const compatible = proficiencyRow('Zulu', 'compatible')

    expect(
      filterAndSortProficiencyPickerItems([neutral, compatible], {
        searchQuery: '',
        sortMode: PROFICIENCY_PICKER_VIEW_DEFAULTS.sortMode,
      }).map((item) => item.label),
    ).toEqual(['Zulu', 'Alpha'])
    expect(compatible.state.isRecommended).toBe(false)
    expect(neutral.state.isRecommended).toBe(false)
  })

  it('uses name as the primary key and compatible strength only as a tie-break', () => {
    const compatible = proficiencyRow('Alpha', 'compatible')
    const neutral = proficiencyRow('Alpha', 'neutral', 'alpha-neutral')
    const laterCompatible = proficiencyRow('Zulu', 'compatible')

    expect(
      filterAndSortProficiencyPickerItems([laterCompatible, neutral, compatible], {
        searchQuery: '',
        sortMode: PROFICIENCY_PICKER_SORT_NAME_ASC,
      }).map((item) => item.optionId),
    ).toEqual([compatible.optionId, neutral.optionId, laterCompatible.optionId])
  })

  it('lets a stronger search hit outrank ability fit', () => {
    const compatible = proficiencyRow('Longbow', 'compatible')
    const neutral = proficiencyRow('Bow', 'neutral')

    expect(
      filterAndSortProficiencyPickerItems([compatible, neutral], {
        searchQuery: 'bow',
        sortMode: PROFICIENCY_PICKER_SORT_BEST_MATCH,
      }).map((item) => item.label),
    ).toEqual(['Bow', 'Longbow'])
  })
})

function proficiencyRow(
  label: string,
  strength: 'neutral' | 'compatible',
  optionId = label.toLowerCase(),
): ProficiencyPickerItem {
  return {
    optionId,
    label,
    state: {
      isAvailable: true,
      disabledReasons: [],
      isRecommended: false,
      recommendation:
        strength === 'compatible'
          ? {
              strength: 'compatible',
              signals: [
                {
                  strength: 'compatible',
                  basis: 'inferred',
                  specificity: 'exact',
                  reason: 'abilityFit',
                },
              ],
            }
          : NEUTRAL_OPTION_RECOMMENDATION,
      canSelect: true,
      isAlreadySelected: false,
      isAlreadyGranted: false,
      isSelectionFull: false,
    },
  }
}
