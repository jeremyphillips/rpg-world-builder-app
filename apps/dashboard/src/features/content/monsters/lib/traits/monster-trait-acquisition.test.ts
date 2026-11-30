import { describe, expect, it } from 'vitest'

import {
  CREATURE_TRAIT_TEMPLATE_IDS,
  CREATURE_TRAIT_VOCABULARY_ENTRIES,
  CREATURE_TRAIT_VOCABULARY_IDS,
  getCreatureTraitSearchTerms,
  MONSTER_TRAIT_FAMILY_DEFINITION_IDS,
} from '@rpg/contracts'
import { familyAcquisitionItemId } from '../../../lib/acquisition'

import { isButtonDropdownFamilyItem, isButtonDropdownLeafItem } from '@rpg/ui'

import {
  monsterTraitAcquisitionDropdownItems,
  parseMonsterTraitAcquisitionId,
} from './monster-trait-acquisition'
import { CREATURE_TRAIT_CUSTOM_DESCRIPTION } from '../../../lib/creature-traits/creature-trait-custom-description'

describe('monsterTraitAcquisitionDropdownItems', () => {
  const items = monsterTraitAcquisitionDropdownItems({ traits: [], templateIds: [] })

  const templateOverlap = new Set<string>(CREATURE_TRAIT_TEMPLATE_IDS)

  it('lists every registered monster preset under its vocabulary group, then custom', () => {
    for (const presetId of CREATURE_TRAIT_VOCABULARY_IDS.filter((id) => !templateOverlap.has(id))) {
      const entry = CREATURE_TRAIT_VOCABULARY_ENTRIES[presetId]
      if (MONSTER_TRAIT_FAMILY_DEFINITION_IDS.has(presetId)) {
        const family = items.find(
          (item) => isButtonDropdownFamilyItem(item) && item.label === entry.label,
        )
        expect(family).toMatchObject({ kind: 'family', groupId: entry.group })
        continue
      }
      expect(items.find((item) => item.id === `preset:${presetId}`)).toMatchObject({
        label: entry.label,
        metadata: entry.description,
        groupId: entry.group,
      })
    }
    expect(items.at(-1)).toMatchObject({
      id: 'custom',
      label: 'Custom trait',
      groupId: 'general',
      metadata: CREATURE_TRAIT_CUSTOM_DESCRIPTION,
    })
    const labels = items.filter((item) => item.groupId === 'movement').map((item) => item.label)
    expect(labels).toEqual([...labels].sort((left, right) => left.localeCompare(right)))
  })

  it('disables a preset that is already on the monster', () => {
    const taken = monsterTraitAcquisitionDropdownItems({
      traits: [{ id: 'fly-1', definitionId: 'flyby' }],
      templateIds: [],
    })
    expect(taken.find((item) => item.id === 'preset:flyby')).toMatchObject({
      disabled: true,
      disabledReason: 'Only one Flyby is allowed.',
      metadata: CREATURE_TRAIT_VOCABULARY_ENTRIES.flyby.description,
    })
    expect(parseMonsterTraitAcquisitionId('preset:flyby')).toEqual({
      type: 'preset',
      presetId: 'flyby',
    })
    expect(parseMonsterTraitAcquisitionId('custom')).toEqual({ type: 'custom' })
  })

  it('passes vocabulary aliases on family acquisition rows', () => {
    const damageAbsorption = items.find(
      (item) => isButtonDropdownFamilyItem(item) && item.label === 'Damage Absorption',
    )
    if (!damageAbsorption || !isButtonDropdownFamilyItem(damageAbsorption)) {
      throw new Error('expected Damage Absorption family')
    }
    const acid = damageAbsorption.children.find(
      (item) =>
        item.id === familyAcquisitionItemId('damage-absorption', { presetId: 'acid-absorption' }),
    )
    expect(acid?.searchTerms).toEqual(expect.arrayContaining(['acid absorption', 'acid']))
    expect(
      damageAbsorption.children.find((item) => item.id === 'preset:acid-absorption'),
    ).toBeUndefined()
  })

  it('creates fire aura draft from family preset selection', () => {
    expect(parseMonsterTraitAcquisitionId('family:damage-aura:preset:fire-aura')).toEqual({
      type: 'family',
      acquisitionId: 'family:damage-aura:preset:fire-aura',
    })
  })

  it('indexes template aliases on light sensitivity family rows', () => {
    const templateItems = monsterTraitAcquisitionDropdownItems({
      traits: [],
      templateIds: ['light-sensitivity'],
    })
    expect(templateItems.find((item) => item.id === 'template:light-sensitivity')).toBeUndefined()
    const family = templateItems.find(
      (item): item is Extract<(typeof templateItems)[number], { kind: 'family' }> =>
        isButtonDropdownFamilyItem(item) && item.label === 'Light Sensitivity',
    )
    expect(family?.kind).toBe('family')
    if (!family) return
    const sunlight = family.children.find((item) => item.label === 'Sunlight Sensitivity')
    expect(sunlight?.aliases).toEqual(
      expect.arrayContaining(['Sunlight Sensitivity', 'Sunlight Weakness']),
    )
    expect(
      parseMonsterTraitAcquisitionId('family:light-sensitivity:preset:sunlight-sensitivity'),
    ).toEqual({
      type: 'family',
      acquisitionId: 'family:light-sensitivity:preset:sunlight-sensitivity',
    })
  })

  it('indexes curated search terms instead of add-menu descriptions', () => {
    const flyby = items.find((item) => item.id === 'preset:flyby')
    expect(flyby).toMatchObject({
      search: { includeSupporting: false },
      searchTerms: expect.arrayContaining(['flying']),
    })
    const freeze = items.find((item) => item.id === 'preset:freeze')
    expect(freeze && isButtonDropdownLeafItem(freeze) ? freeze.searchTerms : undefined).toEqual(
      expect.arrayContaining(['cold']),
    )
    expect(getCreatureTraitSearchTerms('flyby')).toContain('flying')
  })
})
