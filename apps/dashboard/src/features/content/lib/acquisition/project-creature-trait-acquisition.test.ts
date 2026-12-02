import { describe, expect, it } from 'vitest'

import {
  buildLabelDescriptionActiveVocabulary,
  buildVocabularyFromSeedSet,
} from '@/features/vocabulary'
import {
  CUSTOM_CONFIGURATION_LABEL,
  DUPLICATE_SPECIES_SENSE_TRAIT_MESSAGE,
  SENSE_SET_ID,
} from '@rpg/contracts'

import {
  familyAcquisitionItemId,
  groupNavigationItemId,
  isAcquisitionFamilyOption,
  isAcquisitionNavigationGroupOption,
  projectCreatureTraitAcquisition,
} from './index'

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
          familyAcquisitionItemId('light-sensitivity', 'generic'),
          familyAcquisitionItemId('light-sensitivity', { presetId: 'sunlight-sensitivity' }),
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

  it('disables the whole light sensitivity family when any variant exists', () => {
    const traits = [{ templateId: 'light-sensitivity', familyId: 'light-sensitivity' }]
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
        child.id === familyAcquisitionItemId('damage-absorption', { presetId: 'fire-absorption' }),
    )
    const generic = family.children.find(
      (child) => child.id === familyAcquisitionItemId('damage-absorption', 'generic'),
    )
    const lightning = family.children.find(
      (child) =>
        child.id ===
        familyAcquisitionItemId('damage-absorption', { presetId: 'lightning-absorption' }),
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
