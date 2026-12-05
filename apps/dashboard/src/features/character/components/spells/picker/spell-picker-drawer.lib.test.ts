import { describe, expect, it } from 'vitest'

import {
  spellPickerCantripChoiceSetFixture,
  spellPickerDetectMagicFixture,
} from './spell-picker-drawer.fixtures'
import {
  filterAndSortSpellPickerItems,
  formatSpellPickerDrawerTitle,
  formatSpellPickerSelectionCountText,
  formatSpellPickerSelectionMetadata,
  getSpellPickerCastingTimeFilterLabel,
  matchesSpellPickerMechanicsFilters,
  normalizeSpellPickerLevelSelection,
  resolveActiveSpellLevelSuffix,
  resolveSpellPickerEmptyStateKind,
  resolveSpellPickerEmptyStateMessage,
  isSpellSelectionFull,
  resolveSpellPickerLevelChipChange,
  resolveValidSpellPickerSort,
  toggleSpellPickerLevelSelection,
} from './spell-picker-drawer.lib'
import type { SearchDocument } from '@rpg/search'

import {
  SPELL_PICKER_LEVELS_ALL,
  SPELL_PICKER_MODE_CANTRIPS,
  SPELL_PICKER_MODE_SPELLS,
  SPELL_PICKER_NO_OPTIONS_MESSAGE,
  SPELL_PICKER_SELECTION_FULL_MESSAGE,
  SPELL_PICKER_SORT_BEST_MATCH,
  SPELL_PICKER_SORT_LEVEL_ASC,
  SPELL_PICKER_SORT_NAME_ASC,
} from './spell-picker-drawer.types'

function spellSearchDocument(
  id: string,
  name: string,
  keyword: string,
  description: string,
): SearchDocument {
  return {
    id,
    fields: [
      { key: 'name', text: name, role: 'primary' },
      { key: 'tag:0', text: keyword, role: 'keyword' },
      { key: 'description', text: description, role: 'secondary' },
      { key: 'combined', text: `${name} ${keyword} ${description}`, role: 'secondary' },
    ],
  }
}
import { spellPickerOpenItemsFixture } from './spell-picker-drawer.fixtures'

describe('spell-picker-drawer.lib', () => {
  it('formats drawer title and selection summary metadata', () => {
    expect(formatSpellPickerDrawerTitle(SPELL_PICKER_MODE_CANTRIPS)).toBe('Choose cantrip')
    expect(formatSpellPickerDrawerTitle(SPELL_PICKER_MODE_SPELLS)).toBe('Choose spells')
    expect(formatSpellPickerSelectionCountText(1, 3)).toBe('1 of 3 selected')
    expect(formatSpellPickerSelectionMetadata(SPELL_PICKER_MODE_CANTRIPS, 'Wizard')).toBe(
      'Wizard cantrips',
    )
    expect(formatSpellPickerSelectionMetadata(SPELL_PICKER_MODE_SPELLS, 'Wizard', 1)).toBe(
      'Wizard spells · 1st level',
    )
  })

  it('resolves empty-state kinds for no options and selection full', () => {
    expect(resolveSpellPickerEmptyStateKind(0, spellPickerCantripChoiceSetFixture, [])).toBe(
      'no-options',
    )
    const [firstCantrip, secondCantrip] = spellPickerCantripChoiceSetFixture.options.map(
      (option) => option.id,
    )
    expect(
      resolveSpellPickerEmptyStateKind(0, spellPickerCantripChoiceSetFixture, [
        firstCantrip!,
        secondCantrip!,
      ]),
    ).toBe('selection-full')
    expect(
      resolveSpellPickerEmptyStateKind(0, spellPickerCantripChoiceSetFixture, [
        firstCantrip!,
        secondCantrip!,
        'stale-cantrip',
      ]),
    ).toBe('selection-full')
    expect(
      isSpellSelectionFull([firstCantrip!, 'stale-cantrip'], spellPickerCantripChoiceSetFixture),
    ).toBe(false)
    expect(resolveSpellPickerEmptyStateMessage('no-options')).toBe(SPELL_PICKER_NO_OPTIONS_MESSAGE)
    expect(resolveSpellPickerEmptyStateMessage('selection-full')).toBe(
      SPELL_PICKER_SELECTION_FULL_MESSAGE,
    )
  })

  it('sorts best_match by recommendation instead of name only', () => {
    const recommended = {
      ...spellPickerOpenItemsFixture[0]!,
      state: {
        ...spellPickerOpenItemsFixture[0]!.state,
        isRecommended: true,
        recommendation: {
          strength: 'strong' as const,
          signals: [],
        },
      },
    }
    const peer = spellPickerOpenItemsFixture[1]!

    expect(
      filterAndSortSpellPickerItems([peer, recommended], {
        searchQuery: '',
        sortMode: SPELL_PICKER_SORT_BEST_MATCH,
      }).map((item) => item.spell.name),
    ).toEqual(['Mage Hand', 'Detect Magic'])
  })

  it('ranks a literal name hit above a keyword hit in best match', () => {
    const nameHit = {
      ...spellPickerOpenItemsFixture[0]!,
      spell: { ...spellPickerOpenItemsFixture[0]!.spell, name: 'Glassember' },
      searchDocument: spellSearchDocument('name-hit', 'Glassember', 'healing', 'A quiet light'),
    }
    const keywordHit = {
      ...spellPickerOpenItemsFixture[1]!,
      spell: { ...spellPickerOpenItemsFixture[1]!.spell, name: 'Plain Ward' },
      searchDocument: spellSearchDocument(
        'keyword-hit',
        'Plain Ward',
        'glassember',
        'A quiet light',
      ),
    }

    expect(
      filterAndSortSpellPickerItems([keywordHit, nameHit], {
        searchQuery: 'ember',
        sortMode: SPELL_PICKER_SORT_BEST_MATCH,
      }).map((item) => item.spell.name),
    ).toEqual(['Glassember', 'Plain Ward'])
  })

  it('uses search score only as a tie-break after name and level', () => {
    const earlyName = {
      ...spellPickerOpenItemsFixture[0]!,
      spell: { ...spellPickerOpenItemsFixture[0]!.spell, name: 'Alpha Ward', level: 1 },
      searchDocument: spellSearchDocument('alpha', 'Alpha Ward', 'ember', 'quiet'),
    }
    const laterName = {
      ...spellPickerOpenItemsFixture[1]!,
      spell: { ...spellPickerOpenItemsFixture[1]!.spell, name: 'Zebra Ward', level: 1 },
      searchDocument: spellSearchDocument('zebra', 'Glassember', 'healing', 'quiet'),
    }

    expect(
      filterAndSortSpellPickerItems([laterName, earlyName], {
        searchQuery: 'ember',
        sortMode: SPELL_PICKER_SORT_NAME_ASC,
      }).map((item) => item.spell.name),
    ).toEqual(['Alpha Ward', 'Zebra Ward'])

    const lowScore = {
      ...earlyName,
      spell: { ...earlyName.spell, name: 'Low Score', level: 1 },
      searchDocument: spellSearchDocument('low', 'Plain Ward', 'glassember', 'quiet'),
    }
    const highScore = {
      ...laterName,
      spell: { ...laterName.spell, name: 'High Score', level: 1 },
      searchDocument: spellSearchDocument('high', 'Glassember', 'healing', 'quiet'),
    }

    expect(
      filterAndSortSpellPickerItems([lowScore, highScore], {
        searchQuery: 'ember',
        sortMode: SPELL_PICKER_SORT_LEVEL_ASC,
      }).map((item) => item.spell.name),
    ).toEqual(['High Score', 'Low Score'])
  })

  it('resets invalid sort modes after mode changes', () => {
    expect(
      resolveValidSpellPickerSort(SPELL_PICKER_MODE_CANTRIPS, false, SPELL_PICKER_SORT_LEVEL_ASC),
    ).toBe(SPELL_PICKER_SORT_NAME_ASC)
  })

  it('normalizes level chip selections to and from All', () => {
    expect(normalizeSpellPickerLevelSelection([1, 2], [1, 2])).toEqual([])
    expect(toggleSpellPickerLevelSelection([], SPELL_PICKER_LEVELS_ALL, [1, 2])).toEqual([])
    expect(toggleSpellPickerLevelSelection([], 1, [1, 2])).toEqual([1])
  })

  it('selects a specific level when All is active without snapping back to All', () => {
    expect(resolveSpellPickerLevelChipChange([], ['__all__', '1'], [1, 2])).toEqual([1])
    expect(resolveSpellPickerLevelChipChange([1], ['1', '__all__'], [1, 2])).toEqual([])
  })

  it('matches mechanics filters with OR within groups and AND across groups', () => {
    const spell = spellPickerDetectMagicFixture
    expect(
      matchesSpellPickerMechanicsFilters(spell, {
        castingTimes: ['action'],
        traits: ['ritual'],
        methods: [],
      }),
    ).toBe(true)
    expect(
      matchesSpellPickerMechanicsFilters(spell, {
        castingTimes: ['bonus-action'],
        traits: ['ritual'],
        methods: [],
      }),
    ).toBe(false)
  })

  it('derives casting-time filter labels from rules vocabulary', () => {
    expect(getSpellPickerCastingTimeFilterLabel('action')).toBe('Action')
    expect(getSpellPickerCastingTimeFilterLabel('bonus-action')).toBe('Bonus action')
    expect(getSpellPickerCastingTimeFilterLabel('1-minute')).toBe('1 minute')
    expect(getSpellPickerCastingTimeFilterLabel('10-minutes')).toBe('10 minutes')
  })

  it('appends prepared level suffix only for a single active level', () => {
    expect(resolveActiveSpellLevelSuffix(SPELL_PICKER_MODE_SPELLS, [1])).toBe(1)
    expect(resolveActiveSpellLevelSuffix(SPELL_PICKER_MODE_SPELLS, [1, 2])).toBeUndefined()
  })
})
