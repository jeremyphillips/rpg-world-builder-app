import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'

import { createEmptyCharacterBuilderDraft, heritageChoiceKey } from '@rpg/contracts'

import { pickSpecies } from '@/features/content'

import { createPopulatedStandaloneBuilderContextFixture } from '../../../../lib/fixtures/character-builder-fixtures'
import { ReviewStepSummary } from './review-step-summary'

describe('ReviewStepSummary', () => {
  const baseContext = createPopulatedStandaloneBuilderContextFixture()

  it('shows verified heritage under the authored group label', () => {
    const elf = pickSpecies('elf')
    const context = {
      ...baseContext,
      catalog: { ...baseContext.catalog, species: [...baseContext.catalog.species, elf] },
    }
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      species: { speciesId: elf.id, heritageId: 'high-elf' },
      choiceSelections: { [heritageChoiceKey(elf.id)]: ['high-elf'] },
      class: { classId: 'srd-cc-5.2.1:fighter', level: 1 as const },
    }

    render(<ReviewStepSummary context={context} draft={draft} preview={null} />)

    expect(screen.getByText('Elven Lineage')).toBeInTheDocument()
    expect(screen.getByText('High Elf')).toBeInTheDocument()
    expect(screen.queryByText('Elf (High Elf)')).not.toBeInTheDocument()
  })

  it('surfaces heritage repair without a restricted option name', () => {
    const elf = pickSpecies('elf')
    const context = {
      ...baseContext,
      catalog: { ...baseContext.catalog, species: [...baseContext.catalog.species, elf] },
    }
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      species: { speciesId: elf.id, heritageId: 'restricted' },
      choiceSelections: { [heritageChoiceKey(elf.id)]: ['restricted'] },
    }

    render(<ReviewStepSummary context={context} draft={draft} preview={null} />)

    expect(screen.getByText(/no longer available/i)).toBeInTheDocument()
    expect(screen.queryByText('High Elf')).not.toBeInTheDocument()
  })
})
