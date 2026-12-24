import { describe, expect, it } from 'vitest'

import { createEmptyCharacterBuilderDraft, indexCharacterBuildCatalog } from '@rpg/contracts'

import { pickSpecies } from '@/features/content'

import {
  createPopulatedStandaloneBuilderContextFixture,
  populatedBuilderCatalog,
} from '../fixtures/character-builder-fixtures'
import { PREVIEW_RAIL_EMPTY_TEXT } from '@rpg/ui'

import {
  formatBuilderDraftCharacterSummary,
  getPreviewAlignmentLine,
  getPreviewIdentityName,
  getPreviewLevelClassLine,
  getPreviewSpeciesLine,
  PREVIEW_UNNAMED_CHARACTER,
} from './preview-identity-summary'

const context = createPopulatedStandaloneBuilderContextFixture()
const catalogIndex = indexCharacterBuildCatalog(context.catalog)

describe('preview identity summary helpers', () => {
  it('renders placeholder lines for an empty draft', () => {
    const draft = createEmptyCharacterBuilderDraft()

    expect(getPreviewIdentityName(draft)).toBe(PREVIEW_UNNAMED_CHARACTER)
    expect(getPreviewLevelClassLine(draft, catalogIndex, context)).toBe(
      `Level 1 · ${PREVIEW_RAIL_EMPTY_TEXT}`,
    )
    expect(getPreviewSpeciesLine(draft, context)).toBe(PREVIEW_RAIL_EMPTY_TEXT)
    expect(getPreviewAlignmentLine(draft)).toBe(PREVIEW_RAIL_EMPTY_TEXT)
  })

  it('renders populated identity lines from draft and catalog', () => {
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      identity: { name: 'Tarin', alignment: 'lg' as const },
      species: { speciesId: 'srd-cc-5.2.1:dwarf' },
      class: { classId: 'srd-cc-5.2.1:fighter', level: 1 as const },
    }

    expect(getPreviewIdentityName(draft)).toBe('Tarin')
    expect(getPreviewLevelClassLine(draft, catalogIndex, context)).toBe('Level 1 Fighter')
    expect(getPreviewSpeciesLine(draft, context)).toBe('Dwarf')
    expect(getPreviewAlignmentLine(draft)).toBe('Lawful Good')
  })

  it('includes subclass names on the level and class line', () => {
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: {
        classId: 'srd-cc-5.2.1:fighter',
        level: 7 as const,
        subclassId: 'srd-cc-5.2.1:champion',
      },
    }

    expect(getPreviewLevelClassLine(draft, catalogIndex, context)).toBe(
      'Level 7 Fighter (Champion)',
    )
  })

  it('shows species without bundling heritage in the species line', () => {
    const elf = pickSpecies('elf')
    const scopedContext = {
      ...context,
      catalog: {
        ...populatedBuilderCatalog,
        species: [...populatedBuilderCatalog.species, elf],
      },
    }
    const scopedIndex = indexCharacterBuildCatalog(scopedContext.catalog)
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      species: { speciesId: elf.id, heritageId: 'high-elf' },
      choiceSelections: { [`species:${elf.id}:heritage`]: ['high-elf'] },
    }

    expect(getPreviewSpeciesLine(draft, scopedContext)).toBe('Elf')
    expect(formatBuilderDraftCharacterSummary(draft, scopedIndex, scopedContext)).toBe(
      'Elf (High Elf)',
    )
  })
})
