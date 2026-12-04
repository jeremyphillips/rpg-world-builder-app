import { describe, expect, it } from 'vitest'

import type { Spell } from '../../../../../content/spell'
import { buildSpellPickerCompactSummary } from '../../spellcasting/resolve-spell-picker-metadata'
import type { SpellPickerItem } from '../../spellcasting/resolve-spell-picker-items'
import { NEUTRAL_OPTION_RECOMMENDATION, type OptionRecommendation } from '../../../recommendation'
import { compareSpellPickerItemsByRecommendation } from '../spell-picker-item'

function makeSpellItem(
  name: string,
  state: Pick<
    SpellPickerItem['state'],
    'isRecommended' | 'canSelect' | 'isAlreadySelected' | 'isSelectionFull'
  >,
  recommendation?: OptionRecommendation,
): SpellPickerItem {
  const slug = name.toLowerCase().replace(/\s+/g, '-')
  const spell = {
    id: `srd-cc-5.2.1:${slug}`,
    slug,
    name,
    level: 0,
    school: 'evocation',
    description: '<p>Test</p>',
    rulesetId: 'srd-cc-5.2.1',
    catalogLayer: 'system',
    status: 'published',
    campaignId: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    classIds: ['bard'],
    castingTime: { normal: { value: 1, unit: 'action' }, canBeCastAsRitual: false },
    range: { kind: 'self' },
    duration: { kind: 'instantaneous' },
    components: { verbal: true },
  } satisfies Spell
  return {
    spell,
    searchText: name,
    compactSummary: buildSpellPickerCompactSummary(spell),
    state: {
      isAvailable: true,
      disabledReasons: [],
      isAlreadySelected: state.isAlreadySelected,
      isSelectionFull: state.isSelectionFull,
      isRecommended: state.isRecommended,
      recommendation:
        recommendation ??
        (state.isRecommended ? { strength: 'strong', signals: [] } : NEUTRAL_OPTION_RECOMMENDATION),
      canSelect: state.canSelect,
    },
  }
}

describe('compareSpellPickerItemsByRecommendation', () => {
  it('ranks recommended spells above peers', () => {
    const recommended = makeSpellItem('Vicious Mockery', {
      isRecommended: true,
      canSelect: true,
      isAlreadySelected: false,
      isSelectionFull: false,
    })
    const peer = makeSpellItem('Dancing Lights', {
      isRecommended: false,
      canSelect: true,
      isAlreadySelected: false,
      isSelectionFull: false,
    })

    expect(compareSpellPickerItemsByRecommendation(recommended, peer)).toBeLessThan(0)
  })

  it('does not sink a selected spell below a later selectable peer', () => {
    const selected = makeSpellItem('Alpha', {
      isRecommended: false,
      canSelect: false,
      isAlreadySelected: true,
      isSelectionFull: false,
    })
    const selectable = makeSpellItem('Zebra', {
      isRecommended: false,
      canSelect: true,
      isAlreadySelected: false,
      isSelectionFull: false,
    })

    expect(compareSpellPickerItemsByRecommendation(selected, selectable)).toBeLessThan(0)
  })

  it('ranks compatible after strong and before neutral', () => {
    const selectable = {
      canSelect: true,
      isAlreadySelected: false,
      isSelectionFull: false,
    }
    const strong = makeSpellItem('Alpha', { ...selectable, isRecommended: true })
    const compatible = makeSpellItem(
      'Mike',
      { ...selectable, isRecommended: false },
      {
        strength: 'compatible',
        signals: [{ strength: 'compatible', basis: 'inferred', specificity: 'exact' }],
      },
    )
    const neutral = makeSpellItem('Zulu', { ...selectable, isRecommended: false })

    expect(compareSpellPickerItemsByRecommendation(strong, compatible)).toBeLessThan(0)
    expect(compareSpellPickerItemsByRecommendation(compatible, neutral)).toBeLessThan(0)
    expect(compatible.state.isRecommended).toBe(false)
  })
})
