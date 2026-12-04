import { describe, expect, it } from 'vitest'

import type { Equipment } from '../../equipment/body'
import { systemDefaultArmorClassRules } from '../../../campaign/patches/campaign-mechanics-patch'
import {
  buildEquipmentCompactSummary as buildEquipmentCompactSummaryWithRules,
  COMPACT_METADATA_LAYOUT,
  joinCompactSegments,
} from '../equipment-compact-display'

function buildEquipmentCompactSummary(equipment: Equipment, profile?: 'standard' | 'compact-row') {
  return buildEquipmentCompactSummaryWithRules(equipment, {
    armorClassRules: systemDefaultArmorClassRules(),
    ...(profile ? { profile } : {}),
  })
}

const dagger = {
  id: 'test:dagger',
  slug: 'dagger',
  rulesetId: 'srd-cc-5.2.1',
  catalogLayer: 'system',
  status: 'published',
  campaignId: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  name: 'Dagger',
  description: '',
  cost: { amount: 2, currency: 'gp' },
  weight: { value: 1, unit: 'lb' },
  kind: 'weapon',
  category: 'simple',
  mode: 'melee',
  properties: ['finesse', 'light', 'thrown'],
  mastery: 'nick',
  damage: { dice: { count: 1, faces: 4 } },
  damageType: 'piercing',
} satisfies Equipment

const plateArmor = {
  id: 'test:plate-armor',
  slug: 'plate-armor',
  rulesetId: 'srd-cc-5.2.1',
  catalogLayer: 'system',
  status: 'published',
  campaignId: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  name: 'Plate Armor',
  description: '',
  cost: { amount: 1500, currency: 'gp' },
  weight: { value: 65, unit: 'lb' },
  kind: 'armor',
  category: 'heavy',
  baseAcOffset: 8,
  stealthDisadvantage: true,
  abilityScoreRequirements: { str: 15 },
} satisfies Equipment

const holySymbolAmulet = {
  id: 'test:holy-symbol-amulet',
  slug: 'holy-symbol-amulet',
  rulesetId: 'srd-cc-5.2.1',
  catalogLayer: 'system',
  status: 'published',
  campaignId: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  name: 'Amulet',
  description: '',
  cost: { amount: 5, currency: 'gp' },
  weight: { value: 1, unit: 'lb' },
  kind: 'adventuring_gear',
  gearKind: 'spellcasting',
  spellcastingGearKind: 'holy_symbol',
  holySymbolUsage: ['worn', 'held'],
} satisfies Equipment

const bracersOfDefense = {
  id: 'test:bracers-of-defense',
  slug: 'bracers-of-defense',
  rulesetId: 'srd-cc-5.2.1',
  catalogLayer: 'system',
  status: 'published',
  campaignId: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  name: 'Bracers of Defense',
  description: '',
  cost: null,
  kind: 'magic_item',
  rarity: 'rare',
  requiresAttunement: true,
  magicItemCategory: 'wondrous_item',
} satisfies Equipment

const ridingHorse = {
  id: 'test:riding-horse',
  slug: 'riding-horse',
  rulesetId: 'srd-cc-5.2.1',
  catalogLayer: 'system',
  status: 'published',
  campaignId: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  name: 'Riding Horse',
  description: '',
  cost: { amount: 75, currency: 'gp' },
  kind: 'mount',
  speed: { value: 60, unit: 'ft' },
  carryingCapacity: { value: 480, unit: 'lb' },
} satisfies Equipment

describe('equipment-compact-display', () => {
  it('joins compact segments with the shared separator', () => {
    expect(joinCompactSegments('AC 16', undefined, 'Heavy armor')).toBe('AC 16 · Heavy armor')
  })

  it('builds weapon comparison groups', () => {
    expect(buildEquipmentCompactSummary(dagger)).toEqual({
      kindLabel: 'Weapon',
      comparisonGroups: ['1d4 Piercing', 'Finesse · Light · Thrown'],
    })
  })

  it('builds armor comparison groups with summary category labels', () => {
    expect(buildEquipmentCompactSummary(plateArmor)).toEqual({
      kindLabel: 'Armor',
      comparisonGroups: ['AC 18 (no Dex)', 'Heavy'],
    })
    const withoutRestriction = {
      stealthDisadvantage: false,
      abilityScoreRequirements: undefined,
    }
    expect(
      buildEquipmentCompactSummary({
        ...plateArmor,
        category: 'light',
        baseAcOffset: 1,
        ...withoutRestriction,
      }).comparisonGroups.join(' · '),
    ).toBe('AC 11 + Dex · Light')
    expect(
      buildEquipmentCompactSummary({
        ...plateArmor,
        category: 'medium',
        baseAcOffset: 4,
        ...withoutRestriction,
      }).comparisonGroups.join(' · '),
    ).toBe('AC 14 + Dex (max 2) · Medium')
    expect(buildEquipmentCompactSummary(plateArmor).comparisonGroups.join(' · ')).toBe(
      'AC 18 (no Dex) · Heavy',
    )
  })

  it('uses descending operators in compact armor lines', () => {
    const rules = { mode: 'descending' as const, base: 10 as const }
    expect(
      buildEquipmentCompactSummaryWithRules(plateArmor, { armorClassRules: rules })
        .comparisonGroups[0],
    ).toBe('AC 2 (no Dex)')
    expect(
      buildEquipmentCompactSummaryWithRules(
        {
          ...plateArmor,
          category: 'light',
          baseAcOffset: 1,
          stealthDisadvantage: false,
          abilityScoreRequirements: undefined,
        },
        { armorClassRules: { mode: 'descending', base: 9 } },
      ).comparisonGroups[0],
    ).toBe('AC 8 - Dex')
    expect(
      buildEquipmentCompactSummaryWithRules(
        {
          ...plateArmor,
          category: 'shields',
          baseAcOffset: undefined,
          acBonus: 2,
          stealthDisadvantage: false,
          abilityScoreRequirements: undefined,
        },
        { armorClassRules: rules },
      ).comparisonGroups[0],
    ).toBe('-2 AC')
  })

  it('formats holy symbol spellcasting gear without the parent gear kind', () => {
    expect(buildEquipmentCompactSummary(holySymbolAmulet)).toEqual({
      kindLabel: 'Adventuring Gear',
      comparisonGroups: ['Holy Symbol', 'Worn or held'],
    })
  })

  it('builds magic item comparison groups', () => {
    expect(buildEquipmentCompactSummary(bracersOfDefense)).toEqual({
      kindLabel: 'Magic Item',
      comparisonGroups: ['Wondrous Item', 'Rare', 'Requires attunement'],
    })
  })

  it('builds mount comparison groups with speed before carrying capacity', () => {
    expect(buildEquipmentCompactSummary(ridingHorse)).toEqual({
      kindLabel: 'Mount',
      comparisonGroups: ['60 ft.', 'Carrying capacity 480 lb'],
    })
  })

  it('emits at most one compact-row fact and never uses weight', () => {
    expect(buildEquipmentCompactSummary(dagger, 'compact-row').comparisonGroups).toEqual([
      '1d4 Piercing',
    ])
    expect(buildEquipmentCompactSummary(plateArmor, 'compact-row').comparisonGroups).toEqual([
      'AC 18 (no Dex)',
    ])
    expect(buildEquipmentCompactSummary(holySymbolAmulet, 'compact-row').comparisonGroups).toEqual([
      'Spellcasting',
    ])
    expect(buildEquipmentCompactSummary(bracersOfDefense, 'compact-row').comparisonGroups).toEqual([
      'Rare',
    ])
    expect(buildEquipmentCompactSummary(ridingHorse, 'compact-row').comparisonGroups).toEqual([
      '60 ft.',
    ])
    expect(
      buildEquipmentCompactSummary(
        {
          ...dagger,
          name: 'Wagon',
          kind: 'vehicle',
          vehicleCategory: 'land',
          speed: { value: 30, unit: 'ft' },
        } as Equipment,
        'compact-row',
      ).comparisonGroups,
    ).toEqual(['30 ft.'])
    expect(
      buildEquipmentCompactSummary(
        {
          ...dagger,
          name: "Smith's Tools",
          kind: 'tool',
          toolCategory: 'artisan',
          ability: 'str',
          utilizes: [{ description: 'Repair', dc: 10 }],
          weight: { value: 8, unit: 'lb' },
        } as Equipment,
        'compact-row',
      ).comparisonGroups,
    ).toEqual(["Artisan's Tools"])
    expect(
      buildEquipmentCompactSummary(
        {
          ...dagger,
          name: 'Skilled Hireling',
          kind: 'service',
          serviceCategory: 'hireling',
          duration: { value: 1, unit: 'day' },
          weight: undefined,
        } as Equipment,
        'compact-row',
      ).comparisonGroups,
    ).toEqual(['Per day'])
    expect(
      buildEquipmentCompactSummary(
        { ...bracersOfDefense, rarity: undefined } as Equipment,
        'compact-row',
      ).comparisonGroups,
    ).toEqual([])
    for (const equipment of [dagger, plateArmor, holySymbolAmulet, ridingHorse]) {
      expect(
        buildEquipmentCompactSummary(equipment, 'compact-row').comparisonGroups.join(' '),
      ).not.toMatch(/lb/)
    }
  })

  it('exposes per-kind compact layouts', () => {
    expect(COMPACT_METADATA_LAYOUT.weapon?.fields).toEqual(['damage', 'properties'])
    expect(COMPACT_METADATA_LAYOUT.magic_item?.fields).toEqual([
      'magicItemCategory',
      'rarity',
      'attunement',
    ])
  })
})
