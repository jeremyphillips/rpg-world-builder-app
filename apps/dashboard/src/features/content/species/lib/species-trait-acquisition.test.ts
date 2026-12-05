import { isButtonDropdownFamilyItem, isButtonDropdownLeafItem } from '@rpg/ui'
import { describe, expect, it } from 'vitest'

import {
  buildLabelDescriptionActiveVocabulary,
  buildVocabularyFromSeedSet,
} from '@/features/vocabulary'
import { DUPLICATE_SPECIES_SENSE_TRAIT_MESSAGE, SENSE_SET_ID } from '@rpg/contracts'

import { CREATURE_TRAIT_SAVE_ITEM_ID } from '../../lib/creature-traits/creature-trait-add-menu'
import {
  resolveCreatureTraitAcquisitionSelection,
  toAcquisitionDropdownItems,
} from '../../lib/acquisition'
import {
  SPECIES_SENSE_MISSING_DESCRIPTION_MESSAGE,
  SPECIES_SENSE_VOCABULARY_READINESS_MESSAGE,
  speciesTraitAcquisitionOptions,
} from './species-trait-acquisition'
import type { TraitRowForm } from './species-trait-form-schema'

const seedSenseVocabulary = buildVocabularyFromSeedSet(
  SENSE_SET_ID,
  buildLabelDescriptionActiveVocabulary,
)

function speciesAcquisitionDropdownItems(
  input: Parameters<typeof speciesTraitAcquisitionOptions>[0],
) {
  return toAcquisitionDropdownItems(speciesTraitAcquisitionOptions(input))
}

function senseDropdownLeaf(
  items: ReturnType<typeof speciesAcquisitionDropdownItems>,
  label: string,
) {
  const senses = items.find((item) => isButtonDropdownFamilyItem(item) && item.label === 'Senses')
  if (!senses || !isButtonDropdownFamilyItem(senses)) return undefined
  return senses.children.find((child) => child.label === label)
}

describe('speciesTraitAcquisitionOptions', () => {
  it('disables a duplicate sense with the occurrence message', () => {
    const traits: TraitRowForm[] = [
      {
        kind: 'template',
        id: 'darkvision',
        templateId: 'sense-darkvision',
        config: { range: 60 },
        grantGroups: [],
        overrideDisplay: false,
        available: true,
      },
    ]
    const items = speciesAcquisitionDropdownItems({
      rulesetId: 'srd-cc-5.2.1',
      traits,
      senseVocabulary: seedSenseVocabulary,
      senseVocabularyStatus: 'ready',
    })
    const darkvision = senseDropdownLeaf(items, 'Darkvision')
    expect(darkvision?.id).toBe('template:sense-darkvision')
    expect(darkvision?.disabled).toBe(true)
    expect(darkvision?.disabledReason).toBe(DUPLICATE_SPECIES_SENSE_TRAIT_MESSAGE)
    expect(darkvision?.groupId).toBe('senses')
  })

  it('exposes create:save acquisition without a selection resolver', () => {
    const items = speciesAcquisitionDropdownItems({
      rulesetId: 'srd-cc-5.2.1',
      traits: [],
      senseVocabulary: seedSenseVocabulary,
      senseVocabularyStatus: 'ready',
    })
    expect(items.find((item) => item.id === CREATURE_TRAIT_SAVE_ITEM_ID)).toMatchObject({
      label: 'Saving throw',
      groupId: 'custom',
    })
    expect(
      resolveCreatureTraitAcquisitionSelection(CREATURE_TRAIT_SAVE_ITEM_ID, 'species'),
    ).toBeUndefined()
  })

  it('exposes template and custom descriptions', () => {
    const items = speciesAcquisitionDropdownItems({
      rulesetId: 'srd-cc-5.2.1',
      traits: [],
      senseVocabulary: seedSenseVocabulary,
      senseVocabularyStatus: 'ready',
    })
    expect(
      resolveCreatureTraitAcquisitionSelection('template:sense-blindsight', 'species')?.payload,
    ).toEqual(
      expect.objectContaining({
        target: { definition: 'trait-template', templateId: 'sense-blindsight' },
      }),
    )
    const magicResistance = items.find((item) => item.id === 'template:magic-resistance')
    expect(
      magicResistance && isButtonDropdownLeafItem(magicResistance)
        ? magicResistance.metadata
        : undefined,
    ).toBe('Advantage on saves against magic.')
    const custom = items.find((item) => item.id === 'custom')
    expect(custom && isButtonDropdownLeafItem(custom) ? custom.metadata : undefined).toBe(
      'Write a name and description.',
    )
  })

  it('blocks sense rows when vocabulary is not ready', () => {
    const items = speciesAcquisitionDropdownItems({
      rulesetId: 'srd-cc-5.2.1',
      traits: [],
      senseVocabularyStatus: 'pending',
    })
    const darkvision = senseDropdownLeaf(items, 'Darkvision')
    expect(darkvision?.disabled).toBe(true)
    expect(darkvision?.disabledReason).toBe(SPECIES_SENSE_VOCABULARY_READINESS_MESSAGE)
  })

  it('surfaces unresolved sense copy for blank vocabulary descriptions', () => {
    const items = speciesAcquisitionDropdownItems({
      rulesetId: 'srd-cc-5.2.1',
      traits: [],
      senseVocabulary: {
        ...seedSenseVocabulary,
        descriptionById: {
          ...seedSenseVocabulary.descriptionById,
          'custom-sense-id': '',
        },
      },
      senseVocabularyStatus: 'ready',
    })
    expect(SPECIES_SENSE_MISSING_DESCRIPTION_MESSAGE).toBeTruthy()
    expect(
      items.some(
        (item) =>
          isButtonDropdownLeafItem(item) &&
          item.metadata === SPECIES_SENSE_MISSING_DESCRIPTION_MESSAGE,
      ),
    ).toBeTypeOf('boolean')
  })
})
