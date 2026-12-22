import { describe, expect, it } from 'vitest'

import {
  createPopulatedStandaloneBuilderContextFixture,
  createStandaloneBuilderCatalogIndexFixture,
} from '../../lib/fixtures/character-builder-fixtures'
import { makeCampaignNpcListItem } from '../../lib/fixtures/character-fixtures'
import { pickSpecies } from '@/features/content'
import { resolveNpcOverviewClassName, resolveNpcOverviewSpeciesName } from './npc-overview-display'

const context = createPopulatedStandaloneBuilderContextFixture()
const catalogIndex = createStandaloneBuilderCatalogIndexFixture(context)

const SAMPLE_NPC = makeCampaignNpcListItem()

describe('resolveNpcOverviewClassName', () => {
  it('resolves the first class entry from the catalog index', () => {
    expect(resolveNpcOverviewClassName(SAMPLE_NPC.character, catalogIndex, { context })).toBe(
      'Fighter',
    )
  })

  it('includes subclass name when present on the saved class entry and playable in context', () => {
    const character = {
      ...SAMPLE_NPC.character,
      classes: [
        {
          classId: 'srd-cc-5.2.1:fighter',
          subclassId: 'srd-cc-5.2.1:champion',
          level: 3,
        },
      ],
    }

    expect(resolveNpcOverviewClassName(character, catalogIndex, { context })).toBe(
      'Fighter (Champion)',
    )
  })

  it('omits a restricted subclass name when context filters it out', () => {
    const elf = pickSpecies('elf')
    const scopedContext = {
      ...context,
      catalog: { ...context.catalog, species: [...context.catalog.species, elf] },
    }
    const scopedIndex = createStandaloneBuilderCatalogIndexFixture(scopedContext)
    const phantomSubclassId = 'srd-cc-5.2.1:phantom-subclass'
    const character = {
      ...SAMPLE_NPC.character,
      classes: [
        {
          classId: 'srd-cc-5.2.1:fighter',
          subclassId: phantomSubclassId,
          level: 3,
        },
      ],
    }

    const label = resolveNpcOverviewClassName(character, scopedIndex, { context: scopedContext })

    expect(label).toBe('Fighter')
    expect(label).not.toMatch(/phantom/i)
  })

  it('title-cases unknown class ids', () => {
    const character = {
      ...SAMPLE_NPC.character,
      classes: [{ classId: 'srd-cc-5.2.1:warlock', level: 1 }],
    }

    expect(resolveNpcOverviewClassName(character, catalogIndex, { context })).toBe('Warlock')
  })

  it('returns an em dash when no classes are present', () => {
    expect(
      resolveNpcOverviewClassName({ ...SAMPLE_NPC.character, classes: [] }, catalogIndex, {
        context,
      }),
    ).toBe('—')
  })
})

describe('resolveNpcOverviewSpeciesName', () => {
  it('resolves species from the catalog index', () => {
    expect(resolveNpcOverviewSpeciesName(SAMPLE_NPC.character, catalogIndex, { context })).toBe(
      'Dwarf',
    )
  })

  it('title-cases unknown species ids', () => {
    const character = {
      ...SAMPLE_NPC.character,
      species: { id: 'srd-cc-5.2.1:elf' },
    }

    expect(resolveNpcOverviewSpeciesName(character, catalogIndex, { context })).toBe('Elf')
  })
})
