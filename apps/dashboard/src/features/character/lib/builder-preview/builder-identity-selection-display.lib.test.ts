import { describe, expect, it } from 'vitest'

import {
  createEmptyCharacterBuilderDraft,
  heritageChoiceKey,
  indexCharacterBuildCatalog,
} from '@rpg/contracts'

import { pickSpecies } from '@/features/content'

import { createPopulatedStandaloneBuilderContextFixture } from '../fixtures/character-builder-fixtures'
import {
  resolveBuilderHeritageSelectionDisplay,
  resolvePlayableCatalogSelectionName,
  resolveVerifiedBuilderSubclassName,
} from './builder-identity-selection-display.lib'
import { indexPlayableBuilderCatalog } from '@rpg/contracts'

describe('builder identity selection display', () => {
  const context = createPopulatedStandaloneBuilderContextFixture()
  const playable = indexPlayableBuilderCatalog(context)

  it('omits restricted heritage names from verified display', () => {
    const elf = pickSpecies('elf')
    const scopedContext = {
      ...context,
      catalog: { ...context.catalog, species: [...context.catalog.species, elf] },
    }
    const scopedIndex = indexCharacterBuildCatalog(scopedContext.catalog)
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      species: { speciesId: elf.id, heritageId: 'restricted' },
      choiceSelections: { [heritageChoiceKey(elf.id)]: ['restricted'] },
    }

    const display = resolveBuilderHeritageSelectionDisplay(draft, scopedContext, scopedIndex)
    expect(display.kind).toBe('repair')
    if (display.kind === 'repair') {
      expect(display.title).toMatch(/no longer available/i)
      expect(display.title).not.toMatch(/High Elf/i)
    }
  })

  it('shows verified heritage with the authored group label', () => {
    const elf = pickSpecies('elf')
    const scopedContext = {
      ...context,
      catalog: { ...context.catalog, species: [...context.catalog.species, elf] },
    }
    const scopedIndex = indexCharacterBuildCatalog(scopedContext.catalog)
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      species: { speciesId: elf.id, heritageId: 'high-elf' },
      choiceSelections: { [heritageChoiceKey(elf.id)]: ['high-elf'] },
    }

    const display = resolveBuilderHeritageSelectionDisplay(draft, scopedContext, scopedIndex)
    expect(display).toEqual({
      kind: 'verified',
      groupLabel: 'Elven Lineage',
      optionName: 'High Elf',
    })
  })

  it('repair display when stored heritage cannot be verified without heritage block', () => {
    const elf = pickSpecies('elf')
    const { heritage: _heritage, ...elfWithoutHeritage } = elf
    const scopedContext = {
      ...context,
      catalog: { ...context.catalog, species: [...context.catalog.species, elfWithoutHeritage] },
    }
    const scopedIndex = indexCharacterBuildCatalog(scopedContext.catalog)
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      species: { speciesId: elf.id, heritageId: 'high-elf' },
      choiceSelections: { [heritageChoiceKey(elf.id)]: ['high-elf'] },
    }

    const display = resolveBuilderHeritageSelectionDisplay(draft, scopedContext, scopedIndex)
    expect(display.kind).toBe('repair')
    if (display.kind === 'repair') {
      expect(display.title).toMatch(/couldn't verify your choice/i)
    }
  })

  it('uses playable catalog names for species and subclass', () => {
    expect(
      resolvePlayableCatalogSelectionName(playable.species, 'srd-cc-5.2.1:dwarf', 'Not selected'),
    ).toBe('Dwarf')

    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: {
        classId: 'srd-cc-5.2.1:fighter',
        level: 7 as const,
        subclassId: 'srd-cc-5.2.1:champion',
      },
    }
    expect(resolveVerifiedBuilderSubclassName(draft, context)).toBe('Champion')
  })

  it('does not show restricted subclass names', () => {
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: {
        classId: 'srd-cc-5.2.1:fighter',
        level: 7 as const,
        subclassId: 'srd-cc-5.2.1:phantom-subclass',
      },
    }

    const name = resolveVerifiedBuilderSubclassName(draft, context)
    expect(name).toMatch(/unavailable/i)
    expect(name).not.toMatch(/phantom/i)
  })
})
