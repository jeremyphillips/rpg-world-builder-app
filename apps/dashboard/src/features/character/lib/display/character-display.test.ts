import { describe, expect, it } from 'vitest'

import {
  createPopulatedStandaloneBuilderContextFixture,
  createStandaloneBuilderCatalogIndexFixture,
  standaloneEquipmentReferenceScope,
} from '../fixtures/character-builder-fixtures'
import {
  buildCharacterCardViewModel,
  buildCharacterDetailViewModel,
  formatCharacterSummaryFromCatalog,
  toCharacterDetailSource,
} from './character-display'
import { pickSpecies } from '@/features/content'

import { makePcCharacter, makeCampaignNpcListItem } from '../fixtures/character-fixtures'

const context = createPopulatedStandaloneBuilderContextFixture()
const catalogIndex = createStandaloneBuilderCatalogIndexFixture(context)

describe('formatCharacterSummaryFromCatalog', () => {
  it('formats a single-class character summary', () => {
    expect(formatCharacterSummaryFromCatalog(makePcCharacter(), catalogIndex)).toBe(
      'Dwarf · Level 1 Fighter',
    )
  })

  it('includes subclass labels when present and playable context is set', () => {
    const character = {
      ...makePcCharacter(),
      classes: [
        {
          classId: 'srd-cc-5.2.1:fighter',
          subclassId: 'srd-cc-5.2.1:champion',
          level: 3,
        },
      ],
    }

    expect(formatCharacterSummaryFromCatalog(character, catalogIndex, { context })).toBe(
      'Dwarf · Level 3 Fighter (Champion)',
    )
  })

  it('omits heritage and subclass names when play context is missing', () => {
    const elf = pickSpecies('elf')
    const scopedContext = {
      ...context,
      catalog: { ...context.catalog, species: [...context.catalog.species, elf] },
    }
    const scopedIndex = createStandaloneBuilderCatalogIndexFixture(scopedContext)
    const character = {
      ...makePcCharacter(),
      species: { id: elf.id, heritageId: 'restricted-heritage' },
      classes: [
        {
          classId: 'srd-cc-5.2.1:fighter',
          subclassId: 'srd-cc-5.2.1:champion',
          level: 3,
        },
      ],
    }

    const summary = formatCharacterSummaryFromCatalog(character, scopedIndex)

    expect(summary).toBe('Elf · Level 3 Fighter')
    expect(summary).not.toMatch(/restricted|champion/i)
  })

  it('formats multiclass summaries with class allocation', () => {
    const character = {
      ...makePcCharacter(),
      classes: [
        { classId: 'srd-cc-5.2.1:fighter', level: 3 },
        { classId: 'srd-cc-5.2.1:rogue', level: 1 },
      ],
    }

    expect(formatCharacterSummaryFromCatalog(character, catalogIndex)).toBe(
      'Dwarf · Level 4 · Fighter 3 / Rogue 1',
    )
  })

  it('omits unverified saved heritage and subclass names when playable context is set', () => {
    const elf = pickSpecies('elf')
    const scopedContext = {
      ...context,
      catalog: { ...context.catalog, species: [...context.catalog.species, elf] },
    }
    const scopedIndex = createStandaloneBuilderCatalogIndexFixture(scopedContext)
    const phantomSubclassId = 'srd-cc-5.2.1:phantom-subclass'
    const character = {
      ...makePcCharacter(),
      species: { id: elf.id, heritageId: 'restricted' },
      classes: [
        {
          classId: 'srd-cc-5.2.1:fighter',
          subclassId: phantomSubclassId,
          level: 3,
        },
      ],
    }

    const summary = formatCharacterSummaryFromCatalog(character, scopedIndex, {
      context: scopedContext,
    })

    expect(summary).toBe('Elf · Level 3 Fighter')
    expect(summary).not.toMatch(/restricted|phantom/i)
  })

  it('does not append per-class level for single-class summaries', () => {
    const character = {
      ...makePcCharacter(),
      classes: [{ classId: 'srd-cc-5.2.1:fighter', level: 4 }],
    }

    expect(formatCharacterSummaryFromCatalog(character, catalogIndex)).toBe(
      'Dwarf · Level 4 Fighter',
    )
    expect(formatCharacterSummaryFromCatalog(character, catalogIndex)).not.toContain('Fighter 4')
  })
})

describe('buildCharacterCardViewModel', () => {
  it('maps roster card fields from the character sheet', () => {
    expect(buildCharacterCardViewModel(makePcCharacter(), catalogIndex)).toEqual({
      id: 'char-sample-1',
      name: 'Verna',
      summary: 'Dwarf · Level 1 Fighter',
    })
  })

  it('maps campaign NPC list rows with the same summary formatter as PCs', () => {
    const npc = makeCampaignNpcListItem().character

    expect(buildCharacterCardViewModel(npc, catalogIndex)).toEqual({
      id: 'npc-1',
      name: 'Captain Aldric',
      summary: 'Dwarf · Level 1 Fighter',
    })
  })
})

describe('buildCharacterDetailViewModel', () => {
  it('derives combat stats, XP, and structured ability tiles from the persisted sheet', () => {
    const viewModel = buildCharacterDetailViewModel({
      source: toCharacterDetailSource(makePcCharacter()),
      catalogIndex,
      rules: context.characterCreationRules,
      equipmentReferenceScope: standaloneEquipmentReferenceScope,
      xpProgression: { entries: [{ level: 1, xpRequired: 0 }] },
    })

    expect(viewModel.identity.summary).toBe('Dwarf · Level 1 Fighter')
    expect(viewModel.identity.xp).toBe('0')
    expect(viewModel.stats).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: 'ac', label: 'AC' }),
        expect.objectContaining({
          id: 'speed',
          footer: { kind: 'meta', text: 'Walk' },
          value: '30',
        }),
      ]),
    )
    expect(viewModel.stats.find((stat) => stat.id === 'speed')).toEqual({
      id: 'speed',
      label: 'Speed',
      value: '30',
      footer: { kind: 'meta', text: 'Walk' },
    })
    expect(viewModel.hitPoints).toEqual({
      current: '11',
      max: '11',
      temporary: '—',
    })
    expect(viewModel.abilities[0]).toEqual(
      expect.objectContaining({
        id: 'str',
        label: 'Strength',
        score: '15',
        modifier: '+2',
      }),
    )
    expect(viewModel.proficiencies.groups).toEqual([])
    expect(viewModel.connections.items).toEqual([])
    expect(viewModel.narrative?.backstory).toContain('hardy dwarf fighter')
  })

  it('maps saved organization reference resolutions for character detail', () => {
    const viewModel = buildCharacterDetailViewModel({
      source: toCharacterDetailSource(makePcCharacter()),
      catalogIndex,
      rules: context.characterCreationRules,
      equipmentReferenceScope: standaloneEquipmentReferenceScope,
      xpProgression: { entries: [{ level: 1, xpRequired: 0 }] },
      organizationReferences: [{ organizationId: 'organization-missing', organization: null }],
    })

    expect(viewModel.connections.items).toEqual([
      {
        id: 'organization:organization-missing',
        label: 'Unavailable organization',
        detail: 'This organization is missing or no longer available.',
      },
    ])
  })

  it('includes unlocked subclass features in class features when a subclass is selected', () => {
    const champion = catalogIndex.subclasses.get('srd-cc-5.2.1:champion')
    expect(champion).toBeDefined()

    const withSubclass = buildCharacterDetailViewModel({
      source: toCharacterDetailSource({
        ...makePcCharacter(),
        classes: [
          {
            classId: 'srd-cc-5.2.1:fighter',
            subclassId: 'srd-cc-5.2.1:champion',
            level: 7,
          },
        ],
      }),
      catalogIndex,
      rules: context.characterCreationRules,
      equipmentReferenceScope: standaloneEquipmentReferenceScope,
      xpProgression: { entries: [{ level: 1, xpRequired: 0 }] },
    })

    expect(
      withSubclass.classFeatures.items.some((item) => item.label === 'Additional Fighting Style'),
    ).toBe(true)

    const withoutSubclass = buildCharacterDetailViewModel({
      source: toCharacterDetailSource({
        ...makePcCharacter(),
        classes: [{ classId: 'srd-cc-5.2.1:fighter', level: 7 }],
      }),
      catalogIndex,
      rules: context.characterCreationRules,
      equipmentReferenceScope: standaloneEquipmentReferenceScope,
      xpProgression: { entries: [{ level: 1, xpRequired: 0 }] },
    })

    expect(
      withoutSubclass.classFeatures.items.some(
        (item) => item.label === 'Additional Fighting Style',
      ),
    ).toBe(false)
  })

  it('uses forward edge labels for character location connection detail', () => {
    const viewModel = buildCharacterDetailViewModel({
      source: toCharacterDetailSource(makePcCharacter()),
      catalogIndex,
      rules: context.characterCreationRules,
      equipmentReferenceScope: standaloneEquipmentReferenceScope,
      xpProgression: { entries: [{ level: 1, xpRequired: 0 }] },
      locationReferences: [
        {
          connection: { id: 'loc-conn-1', locationId: 'loc-1', kind: 'resides_at' },
          location: {
            id: 'loc-1',
            campaignId: 'campaign-1',
            name: 'Harbor House',
            slug: 'harbor-house',
            kind: 'structure',
          } as never,
        },
      ],
    })

    expect(viewModel.connections.items).toEqual([
      {
        id: 'location:loc-conn-1',
        label: 'Harbor House',
        detail: 'Resides at',
      },
    ])
  })
})
