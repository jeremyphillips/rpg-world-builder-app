import * as contracts from '@rpg/contracts'
import { describe, expect, it, vi } from 'vitest'

import {
  buildLabelDescriptionActiveVocabulary,
  buildVocabularyFromSeedSet,
} from '@/features/vocabulary'
import {
  CUSTOM_CONFIGURATION_LABEL,
  DUPLICATE_SPECIES_SENSE_TRAIT_MESSAGE,
  SENSE_SET_ID,
  creatureTraitTemplateOccurrenceMessage,
} from '@rpg/contracts'

import {
  familyAcquisitionItemId,
  groupNavigationItemId,
  isAcquisitionFamilyOption,
  isAcquisitionNavigationGroupOption,
  projectCreatureTraitAcquisition,
  toAcquisitionDropdownItems,
} from './index'
import { SPECIES_SENSE_VOCABULARY_READINESS_MESSAGE } from './project-creature-trait-acquisition'

const seedSenseVocabulary = buildVocabularyFromSeedSet(
  SENSE_SET_ID,
  buildLabelDescriptionActiveVocabulary,
)

describe('projectCreatureTraitAcquisition', () => {
  it('nests species senses under one navigation group drill-down', () => {
    const { items, groups } = projectCreatureTraitAcquisition({
      host: 'species',
      rulesetId: 'srd-cc-5.2.1',
      traits: [],
      senseVocabulary: seedSenseVocabulary,
      senseVocabularyStatus: 'ready',
    })
    expect(groups).toEqual(
      expect.arrayContaining([
        { id: 'senses', label: '' },
        { id: 'templates', label: 'Templates' },
      ]),
    )
    expect(items.some((item) => 'id' in item && item.id === 'template:sense-darkvision')).toBe(
      false,
    )
    const senses = items.find(isAcquisitionNavigationGroupOption)
    expect(senses).toMatchObject({
      kind: 'navigationGroup',
      navigationGroupId: 'senses',
      label: 'Senses',
      groupId: 'senses',
    })
    expect(senses && isAcquisitionNavigationGroupOption(senses) ? senses.children.length : 0).toBe(
      4,
    )
    expect(
      senses && isAcquisitionNavigationGroupOption(senses) ? senses.children[0]?.id : '',
    ).toMatch(/^template:sense-/)
    expect(groupNavigationItemId('senses')).toBe('group-nav:senses')
  })

  it('matches light sensitivity family shape on both hosts', () => {
    for (const host of ['species', 'monster'] as const) {
      const { items } = projectCreatureTraitAcquisition({
        host,
        rulesetId: 'srd-cc-5.2.1',
        traits: [],
        ...(host === 'species'
          ? { senseVocabulary: seedSenseVocabulary, senseVocabularyStatus: 'ready' as const }
          : {}),
      })
      const family = items.find(
        (item) => isAcquisitionFamilyOption(item) && item.familyId === 'light-sensitivity',
      )
      if (!family || !isAcquisitionFamilyOption(family)) throw new Error('expected family')
      expect(family.children).toHaveLength(4)
      expect(family.children[0]?.label).toBe(CUSTOM_CONFIGURATION_LABEL)
      expect(family.children.map((child) => child.id)).toEqual(
        expect.arrayContaining([
          familyAcquisitionItemId(
            {
              namespace: 'creature-trait',
              definitionId: 'light-sensitivity',
              familyId: 'light-sensitivity',
            },
            'generic',
          ),
          familyAcquisitionItemId(
            {
              namespace: 'creature-trait',
              definitionId: 'light-sensitivity',
              familyId: 'light-sensitivity',
            },
            { presetId: 'sunlight-sensitivity' },
          ),
        ]),
      )
    }
  })

  it('omits senses for monsters', () => {
    const { items } = projectCreatureTraitAcquisition({
      host: 'monster',
      rulesetId: 'srd-cc-5.2.1',
      traits: [],
    })
    expect(items.some(isAcquisitionNavigationGroupOption)).toBe(false)
  })

  it('disables only the taken sense child inside the senses group', () => {
    const { items } = projectCreatureTraitAcquisition({
      host: 'species',
      rulesetId: 'srd-cc-5.2.1',
      traits: [{ templateId: 'sense-darkvision' }],
      senseVocabulary: seedSenseVocabulary,
      senseVocabularyStatus: 'ready',
    })
    const senses = items.find(isAcquisitionNavigationGroupOption)
    if (!senses || !isAcquisitionNavigationGroupOption(senses)) throw new Error('expected senses')
    const darkvision = senses.children.find((child) => child.id === 'template:sense-darkvision')
    const blindsight = senses.children.find((child) => child.id === 'template:sense-blindsight')
    expect(darkvision?.availability.status).toBe('unavailable')
    expect(
      darkvision?.availability.status === 'unavailable' ? darkvision.availability.message : '',
    ).toBe(DUPLICATE_SPECIES_SENSE_TRAIT_MESSAGE)
    expect(blindsight?.availability.status).toBe('available')
    expect(senses.availability.status).toBe('available')
  })

  it.each([
    {
      label: 'named preset row',
      traits: [
        {
          templateId: 'light-sensitivity',
          familyId: 'light-sensitivity',
          recognizedPresetId: 'sunlight-sensitivity',
        },
      ],
    },
    {
      label: 'nameOverride row',
      traits: [
        { templateId: 'light-sensitivity', nameOverride: 'Dim light glare' } as {
          templateId: string
        },
      ],
    },
    {
      label: 'hydrated templateId without family metadata',
      traits: [{ templateId: 'light-sensitivity' }],
    },
  ])('disables the whole light sensitivity family for $label', ({ traits }) => {
    for (const host of ['species', 'monster'] as const) {
      const { items } = projectCreatureTraitAcquisition({
        host,
        rulesetId: 'srd-cc-5.2.1',
        traits,
        ...(host === 'species'
          ? { senseVocabulary: seedSenseVocabulary, senseVocabularyStatus: 'ready' as const }
          : {}),
      })
      const family = items.find(
        (item) => isAcquisitionFamilyOption(item) && item.familyId === 'light-sensitivity',
      )
      expect(family && isAcquisitionFamilyOption(family) ? family.availability.status : '').toBe(
        'unavailable',
      )
      if (!family || !isAcquisitionFamilyOption(family)) throw new Error('expected family')
      for (const child of family.children) {
        expect(child.availability.status).toBe('unavailable')
      }
    }
  })

  it('does not treat familyId alone as a second light sensitivity slot', () => {
    const { items } = projectCreatureTraitAcquisition({
      host: 'monster',
      rulesetId: 'srd-cc-5.2.1',
      traits: [{ familyId: 'light-sensitivity' }],
    })
    const family = items.find(
      (item) => isAcquisitionFamilyOption(item) && item.familyId === 'light-sensitivity',
    )
    expect(family && isAcquisitionFamilyOption(family) ? family.availability.status : '').toBe(
      'available',
    )
  })

  it('disables sense children with vocabulary readiness and rolls the parent when every child shares it', () => {
    const { items } = projectCreatureTraitAcquisition({
      host: 'species',
      rulesetId: 'srd-cc-5.2.1',
      traits: [],
      senseVocabularyStatus: 'pending',
    })
    const senses = items.find(isAcquisitionNavigationGroupOption)
    if (!senses || !isAcquisitionNavigationGroupOption(senses)) throw new Error('expected senses')
    expect(senses.availability.status).toBe('unavailable')
    expect(senses.availability.status === 'unavailable' ? senses.availability.message : '').toBe(
      SPECIES_SENSE_VOCABULARY_READINESS_MESSAGE,
    )
    for (const child of senses.children) {
      expect(child.availability.status).toBe('unavailable')
      expect(child.availability.status === 'unavailable' ? child.availability.message : '').toBe(
        SPECIES_SENSE_VOCABULARY_READINESS_MESSAGE,
      )
    }
  })

  it('keeps a single eligible sense as a navigation drill-down', async () => {
    const actual = await vi.importActual<typeof contracts>('@rpg/contracts')
    const listForRuleset = actual.listCreatureTraitTemplatesForRuleset
    const listSpy = vi.spyOn(contracts, 'listCreatureTraitTemplatesForRuleset')
    listSpy.mockImplementation((rulesetId, host) => {
      if (host === 'species' && rulesetId === 'srd-cc-5.2.1') return ['sense-darkvision']
      return listForRuleset(rulesetId, host)
    })
    try {
      const { items } = projectCreatureTraitAcquisition({
        host: 'species',
        rulesetId: 'srd-cc-5.2.1',
        traits: [],
        senseVocabulary: seedSenseVocabulary,
        senseVocabularyStatus: 'ready',
      })
      const senses = items.find(isAcquisitionNavigationGroupOption)
      expect(senses).toMatchObject({ kind: 'navigationGroup', label: 'Senses' })
      expect(
        senses && isAcquisitionNavigationGroupOption(senses) ? senses.children.length : 0,
      ).toBe(1)
      expect(items.some((item) => 'id' in item && item.id === 'template:sense-darkvision')).toBe(
        false,
      )
    } finally {
      listSpy.mockRestore()
    }
  })

  it('maps disabled dropdown rows with the same reason as the projected leaf', () => {
    const occurrenceMessage = creatureTraitTemplateOccurrenceMessage('Flyby')
    const { items } = projectCreatureTraitAcquisition({
      host: 'monster',
      rulesetId: 'srd-cc-5.2.1',
      traits: [{ definitionId: 'flyby' }],
    })
    const flybyOption = items.find((item) => 'id' in item && item.id === 'preset:flyby')
    if (!flybyOption || !('availability' in flybyOption)) throw new Error('expected flyby leaf')
    expect(flybyOption.availability).toMatchObject({
      status: 'unavailable',
      message: occurrenceMessage,
    })
    const dropdownFlyby = toAcquisitionDropdownItems(items).find(
      (item) => item.id === 'preset:flyby',
    )
    expect(dropdownFlyby).toMatchObject({ disabled: true, disabledReason: occurrenceMessage })
  })

  it('keeps damage absorption generic and siblings available when fire is taken', () => {
    const { items } = projectCreatureTraitAcquisition({
      host: 'monster',
      rulesetId: 'srd-cc-5.2.1',
      traits: [{ definitionId: 'damage-absorption', damageTypeId: 'fire' }],
    })
    const family = items.find(
      (item) => isAcquisitionFamilyOption(item) && item.familyId === 'damage-absorption',
    )
    if (!family || !isAcquisitionFamilyOption(family)) throw new Error('expected family')
    expect(family.availability.status).toBe('available')
    const fire = family.children.find(
      (child) =>
        child.id ===
        familyAcquisitionItemId(
          {
            namespace: 'creature-trait',
            definitionId: 'damage-absorption',
            familyId: 'damage-absorption',
          },
          { presetId: 'fire-absorption' },
        ),
    )
    const generic = family.children.find(
      (child) =>
        child.id ===
        familyAcquisitionItemId(
          {
            namespace: 'creature-trait',
            definitionId: 'damage-absorption',
            familyId: 'damage-absorption',
          },
          'generic',
        ),
    )
    const lightning = family.children.find(
      (child) =>
        child.id ===
        familyAcquisitionItemId(
          {
            namespace: 'creature-trait',
            definitionId: 'damage-absorption',
            familyId: 'damage-absorption',
          },
          { presetId: 'lightning-absorption' },
        ),
    )
    expect(fire?.availability.status).toBe('unavailable')
    expect(generic?.availability.status).toBe('available')
    expect(lightning?.availability.status).toBe('available')
  })

  it('disables flyby in place when taken', () => {
    const { items } = projectCreatureTraitAcquisition({
      host: 'monster',
      rulesetId: 'srd-cc-5.2.1',
      traits: [{ definitionId: 'flyby' }],
    })
    const flyby = items.find((item) => 'id' in item && item.id === 'preset:flyby')
    expect(flyby && 'availability' in flyby ? flyby.availability.status : '').toBe('unavailable')
  })

  it('disables legendary resistance template when already present', () => {
    for (const host of ['species', 'monster'] as const) {
      const { items } = projectCreatureTraitAcquisition({
        host,
        rulesetId: 'srd-cc-5.2.1',
        traits: [{ templateId: 'legendary-resistance' }],
        ...(host === 'species'
          ? { senseVocabulary: seedSenseVocabulary, senseVocabularyStatus: 'ready' as const }
          : {}),
      })
      const legendary = items.find(
        (item) => 'id' in item && item.id === 'template:legendary-resistance',
      )
      expect(legendary && 'availability' in legendary ? legendary.availability.status : '').toBe(
        'unavailable',
      )
    }
  })
})
