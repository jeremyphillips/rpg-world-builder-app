import { describe, expect, it } from 'vitest'

import {
  CREATURE_TRAIT_TEMPLATE_IDS,
  CREATURE_TRAIT_VOCABULARY_ENTRIES,
  CREATURE_TRAIT_VOCABULARY_IDS,
  getCreatureTraitSearchTerms,
  listPresetFamilies,
} from '@rpg/contracts'
import { familyAcquisitionItemId, toAcquisitionDropdownItems } from '../../../../lib/acquisition'
import { resolveCreatureTraitAcquisitionSelection } from '../../../../lib/acquisition/creature-trait-acquisition-selection'

import { isButtonDropdownFamilyItem, isButtonDropdownLeafItem } from '@rpg/ui'

import { monsterTraitAcquisitionOptions } from '../monster-trait-acquisition'
import { CREATURE_TRAIT_SAVE_ITEM_ID } from '../../../../lib/creature-traits/creature-trait-add-menu'
import { CREATURE_TRAIT_CUSTOM_DESCRIPTION } from '../../../../lib/creature-traits/creature-trait-custom-description'

describe('monsterTraitAcquisitionOptions', () => {
  const items = toAcquisitionDropdownItems(
    monsterTraitAcquisitionOptions({
      rulesetId: 'srd-cc-5.2.1',
      traits: [],
    }),
  )

  const templateOverlap = new Set<string>(CREATURE_TRAIT_TEMPLATE_IDS)

  it('lists every registered monster preset under its vocabulary group, then custom', () => {
    for (const presetId of CREATURE_TRAIT_VOCABULARY_IDS.filter((id) => !templateOverlap.has(id))) {
      const entry = CREATURE_TRAIT_VOCABULARY_ENTRIES[presetId]
      if (listPresetFamilies('creature-trait', presetId).length > 0) {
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
    expect(items.at(-2)).toMatchObject({
      id: 'custom',
      label: 'Custom trait',
      groupId: 'general',
      metadata: CREATURE_TRAIT_CUSTOM_DESCRIPTION,
    })
    expect(items.at(-1)).toMatchObject({
      id: CREATURE_TRAIT_SAVE_ITEM_ID,
      label: 'Saving throw',
      groupId: 'general',
    })
    const labels = items.filter((item) => item.groupId === 'movement').map((item) => item.label)
    expect(labels).toEqual([...labels].sort((left, right) => left.localeCompare(right)))
  })

  it('exposes create:save acquisition without a selection resolver', () => {
    expect(items.find((item) => item.id === CREATURE_TRAIT_SAVE_ITEM_ID)).toMatchObject({
      label: 'Saving throw',
      groupId: 'general',
    })
    expect(
      resolveCreatureTraitAcquisitionSelection(CREATURE_TRAIT_SAVE_ITEM_ID, 'monster'),
    ).toBeUndefined()
  })

  it('disables a preset that is already on the monster', () => {
    const taken = toAcquisitionDropdownItems(
      monsterTraitAcquisitionOptions({
        rulesetId: 'srd-cc-5.2.1',
        traits: [{ id: 'fly-1', definitionId: 'flyby' }],
      }),
    )
    expect(taken.find((item) => item.id === 'preset:flyby')).toMatchObject({
      disabled: true,
      disabledReason: 'Only one Flyby is allowed.',
      metadata: CREATURE_TRAIT_VOCABULARY_ENTRIES.flyby.description,
    })
    expect(
      resolveCreatureTraitAcquisitionSelection('preset:flyby', 'monster')?.payload.target,
    ).toEqual({
      definition: 'monster-trait',
      definitionId: 'flyby',
    })
    expect(resolveCreatureTraitAcquisitionSelection('custom', 'monster')).toBeUndefined()
  })

  it('indexes registration search terms on family acquisition rows', () => {
    const damageAbsorption = items.find(
      (item) => isButtonDropdownFamilyItem(item) && item.label === 'Damage Absorption',
    )
    if (!damageAbsorption || !isButtonDropdownFamilyItem(damageAbsorption)) {
      throw new Error('expected Damage Absorption family')
    }
    const acid = damageAbsorption.children.find(
      (item) =>
        item.id ===
        familyAcquisitionItemId(
          {
            namespace: 'creature-trait',
            definitionId: 'damage-absorption',
            familyId: 'damage-absorption',
          },
          { presetId: 'acid-absorption' },
        ),
    )
    expect(acid?.searchTerms).toEqual(expect.arrayContaining(['acid absorption', 'acid']))
    expect(acid?.metadata).toBe('Regain Hit Points from Acid damage.')
    expect(
      damageAbsorption.children.find((item) => item.id === 'preset:acid-absorption'),
    ).toBeUndefined()
  })

  it('resolves fire aura from family preset selection', () => {
    expect(
      resolveCreatureTraitAcquisitionSelection(
        'family:creature-trait:damage-aura:damage-aura:preset:fire-aura',
        'monster',
      )?.payload.familyId,
    ).toBe('damage-aura')
  })

  it('projects registration copy on light sensitivity family rows', () => {
    const templateItems = toAcquisitionDropdownItems(
      monsterTraitAcquisitionOptions({
        rulesetId: 'srd-cc-5.2.1',
        traits: [],
      }),
    )
    expect(templateItems.find((item) => item.id === 'template:light-sensitivity')).toBeUndefined()
    const family = templateItems.find(
      (item): item is Extract<(typeof templateItems)[number], { kind: 'family' }> =>
        isButtonDropdownFamilyItem(item) && item.label === 'Light Sensitivity',
    )
    expect(family?.kind).toBe('family')
    if (!family) return
    const sunlight = family.children.find((item) => item.label === 'Sunlight Sensitivity')
    expect(sunlight?.metadata).toBe('Disadvantage on attacks and checks in sunlight.')
    expect(sunlight?.searchTerms).toEqual(
      expect.arrayContaining(['sunlight sensitivity', 'sunlight']),
    )
    expect(
      resolveCreatureTraitAcquisitionSelection(
        'family:creature-trait:light-sensitivity:light-sensitivity:preset:sunlight-sensitivity',
        'monster',
      )?.payload.recognizedPresetId,
    ).toBe('sunlight-sensitivity')
  })

  it('uses vocabulary descriptions for overlapping template rows', () => {
    const templateItems = toAcquisitionDropdownItems(
      monsterTraitAcquisitionOptions({
        rulesetId: 'srd-cc-5.2.1',
        traits: [],
      }),
    )
    const magicResistance = templateItems.find((item) => item.id === 'template:magic-resistance')
    const packTactics = templateItems.find((item) => item.id === 'template:pack-tactics')
    expect(
      magicResistance && isButtonDropdownLeafItem(magicResistance)
        ? magicResistance.metadata
        : undefined,
    ).toBe('Advantage on saves against magic.')
    expect(
      packTactics && isButtonDropdownLeafItem(packTactics) ? packTactics.metadata : undefined,
    ).toBe('Gain Advantage on attacks near allies.')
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
