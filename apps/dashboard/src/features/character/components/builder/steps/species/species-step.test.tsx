import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useCallback, useMemo, useState } from 'react'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expectNoAxeViolations, itAxe } from '@rpg/ui/test-utils'

import {
  characterBuilderDependentChoiceMessages,
  createEmptyCharacterBuilderDraft,
  DEFAULT_SYSTEM_RULESET_ID,
  DEPENDENT_CHOICE_KINDS,
  formatFieldMessage,
  resolveCharacterBuild,
  type BuilderGraphChange,
  type CharacterBuilderDraft,
  type CharacterBuildContext,
} from '@rpg/contracts'
import { listLanguageSeedOptions } from '@rpg/catalog/vocabulary'

import { getDrowHeritageSpellCatalog } from '@/features/content'
import { pickSpecies } from '@/features/content'
import { useDamageTypeVocabulary } from '@/features/vocabulary'
import { makeSpecies } from '@/test/fixtures/factories/species'
import {
  createStandaloneBuilderContextFixture,
  createCampaignPcBuilderContextFixture,
  populatedBuilderCatalog,
} from '../../../../lib/fixtures/character-builder-fixtures'
import { CHANGE_HERITAGE_LABEL } from '../../../../lib/builder/builder-parent-choice-status.lib'
import type { BuilderSessionGraphResult } from '../../../../session/apply-builder-session-edit.lib'
import { SpeciesStep } from './species-step'

const unchangedGraphResult = { kind: 'unchanged' } satisfies BuilderSessionGraphResult

vi.mock('@/features/vocabulary', async (importOriginal) => ({
  ...(await importOriginal()),
  useDamageTypeVocabulary: vi.fn(() => ({ vocabulary: undefined })),
  useSenseVocabulary: vi.fn(() => ({ vocabulary: undefined })),
}))

const dwarfWithTraits = makeSpecies({
  ...populatedBuilderCatalog.species[0]!,
  traits: [
    {
      kind: 'grant',
      id: 'darkvision',
      grantGroups: [
        {
          grants: [{ id: 'sense-1', kind: 'sense', type: 'darkvision', range: 120 }],
        },
      ],
    },
    {
      kind: 'custom',
      id: 'dwarven-resilience',
      name: 'Dwarven Resilience',
      description: '<p>Poison resistance.</p>',
    },
  ],
})

const elf = pickSpecies('elf')

function createDwarfContext() {
  return createStandaloneBuilderContextFixture({
    catalog: {
      ...populatedBuilderCatalog,
      species: [dwarfWithTraits],
      languages: [...listLanguageSeedOptions(DEFAULT_SYSTEM_RULESET_ID)],
    },
  })
}

function createElfContext() {
  return createStandaloneBuilderContextFixture({
    catalog: {
      ...populatedBuilderCatalog,
      species: [elf],
      spells: getDrowHeritageSpellCatalog(),
      languages: [...listLanguageSeedOptions(DEFAULT_SYSTEM_RULESET_ID)],
    },
  })
}

function renderSpeciesStep({
  context,
  draft = createEmptyCharacterBuilderDraft(),
  applyGraphChange = vi.fn(),
}: {
  context: CharacterBuildContext
  draft?: CharacterBuilderDraft
  applyGraphChange?: (change: BuilderGraphChange) => BuilderSessionGraphResult
}) {
  const resolution = resolveCharacterBuild(draft, context)

  return render(
    <SpeciesStep
      resolution={resolution}
      validationIssues={[]}
      applyGraphChange={applyGraphChange ?? (() => unchangedGraphResult)}
    />,
  )
}

function StatefulSpeciesStep({
  context,
  initialDraft = createEmptyCharacterBuilderDraft(),
  applyGraphChangeSpy,
}: {
  context: ReturnType<typeof createElfContext>
  initialDraft?: CharacterBuilderDraft
  applyGraphChangeSpy?: (change: BuilderGraphChange) => BuilderSessionGraphResult
}) {
  const [draft, setDraft] = useState(initialDraft)
  const resolution = useMemo(() => resolveCharacterBuild(draft, context), [context, draft])

  const applyGraphChange = useCallback(
    (change: BuilderGraphChange) => {
      const spyResult = applyGraphChangeSpy?.(change)
      if (change.type === 'setSpecies') {
        setDraft((current) => ({
          ...current,
          species: {
            ...current.species,
            speciesId: change.speciesId,
            heritageId: undefined,
          },
        }))
      }
      return spyResult ?? unchangedGraphResult
    },
    [applyGraphChangeSpy],
  )

  return (
    <SpeciesStep
      resolution={resolution}
      validationIssues={[]}
      applyGraphChange={applyGraphChange}
    />
  )
}

function speciesCard(speciesId: string): HTMLElement | null {
  const radio = document.getElementById(`character-builder-species-${speciesId}`)
  return radio?.closest('.ui-card') ?? null
}

describe('SpeciesStep', () => {
  beforeEach(() => {
    if (!HTMLElement.prototype.scrollIntoView) {
      HTMLElement.prototype.scrollIntoView = vi.fn()
    }
  })

  it('selects a species when the card is clicked', async () => {
    const user = userEvent.setup()
    const applyGraphChange = vi.fn()
    const context = createDwarfContext()

    renderSpeciesStep({ context, applyGraphChange })

    await user.click(screen.getByRole('radio', { name: /Dwarf/i }))
    expect(applyGraphChange).toHaveBeenCalledWith({
      type: 'setSpecies',
      speciesId: 'srd-cc-5.2.1:dwarf',
    })
  })

  it('omits restricted heritage names from unselected species details', async () => {
    const context = createElfContext()
    const user = userEvent.setup()
    const filtered = {
      ...elf,
      heritage: {
        ...elf.heritage!,
        options: elf.heritage!.options.map((option) =>
          option.id === 'drow' ? { ...option, campaignAccess: { available: false } } : option,
        ),
      },
    }
    renderSpeciesStep({
      context: { ...context, catalog: { ...context.catalog, species: [filtered] } },
    })
    await user.click(screen.getByRole('button', { name: 'View Elf details' }))
    expect(await screen.findByRole('dialog')).toHaveTextContent('High Elf')
    expect(screen.getByRole('dialog')).not.toHaveTextContent('Drow')
  })

  it('explains unsupported multiple choices without requiring an optional selection', () => {
    const context = createElfContext()
    const multiple = { ...elf, heritage: { ...elf.heritage!, choose: 2 } }
    renderSpeciesStep({
      context: { ...context, catalog: { ...context.catalog, species: [multiple] } },
      draft: { ...createEmptyCharacterBuilderDraft(), species: { speciesId: elf.id } },
    })
    expect(
      screen.getByText('The builder can’t yet handle multiple choices for Elven Lineage.'),
    ).toBeVisible()
  })

  it('opens details without changing selection', async () => {
    const user = userEvent.setup()
    const applyGraphChange = vi.fn()
    const context = createDwarfContext()

    renderSpeciesStep({ context, applyGraphChange })

    await user.click(screen.getByRole('button', { name: 'View Dwarf details' }))

    const dialog = screen.getByRole('dialog')

    expect(dialog.querySelector('img')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Dwarf' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Traits' })).toBeInTheDocument()
    expect(applyGraphChange).not.toHaveBeenCalled()
  })

  it('uses the campaign damage vocabulary in saved species heritage details', async () => {
    const context = createCampaignPcBuilderContextFixture({
      catalog: { ...populatedBuilderCatalog, species: [pickSpecies('dragonborn')] },
    })
    vi.mocked(useDamageTypeVocabulary).mockImplementation(
      (id) =>
        ({
          vocabulary:
            id === context.rulesScope.campaignId
              ? { labelById: { acid: 'Grave Frost' }, activeIds: new Set(['acid']) }
              : undefined,
        }) as ReturnType<typeof useDamageTypeVocabulary>,
    )
    const user = userEvent.setup()

    renderSpeciesStep({ context })
    await user.click(screen.getByRole('button', { name: 'View Dragonborn details' }))

    expect(useDamageTypeVocabulary).toHaveBeenCalledWith(context.rulesScope.campaignId)
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveTextContent('Grave Frost damage type')
    expect(dialog).toHaveTextContent('Grave Frost resistance')
  })

  it('selects from the sheet and closes it', async () => {
    const user = userEvent.setup()
    const applyGraphChange = vi.fn()
    const context = createDwarfContext()

    renderSpeciesStep({ context, applyGraphChange })

    await user.click(screen.getByRole('button', { name: 'View Dwarf details' }))
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Select species' }),
    )

    expect(applyGraphChange).toHaveBeenCalledWith({
      type: 'setSpecies',
      speciesId: 'srd-cc-5.2.1:dwarf',
    })
    expect(screen.queryByRole('heading', { name: 'Traits' })).not.toBeInTheDocument()
  })

  it('hides inline heritage selection while ENABLE_INLINE_HERITAGE_SELECTION is false', async () => {
    const user = userEvent.setup()
    const context = createElfContext()

    render(<StatefulSpeciesStep context={context} />)

    await user.click(screen.getByRole('radio', { name: /Elf/i }))

    const elfCard = speciesCard(elf.id)
    expect(
      within(elfCard as HTMLElement).queryByRole('region', { name: 'Elven Lineage' }),
    ).not.toBeInTheDocument()
  })

  it('hides Change heritage in the details sheet while inline heritage is disabled', async () => {
    const user = userEvent.setup()
    const context = createElfContext()
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      species: { speciesId: elf.id },
    }

    renderSpeciesStep({ context, draft })

    await user.click(screen.getByRole('button', { name: 'View Elf details' }))

    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByText('Dancing Lights cantrip', { exact: false })).toBeInTheDocument()
    expect(
      within(dialog).queryByRole('button', { name: CHANGE_HERITAGE_LABEL }),
    ).not.toBeInTheDocument()
  })

  it('does not show heritage title meta on the selected Elf card while inline heritage is disabled', () => {
    const context = createElfContext()
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      species: { speciesId: elf.id, heritageId: 'drow' },
      choiceSelections: {
        [`species:${elf.id}:heritage`]: ['drow'],
      },
    }

    renderSpeciesStep({ context, draft })

    const elfCard = speciesCard(elf.id)
    expect(elfCard).not.toHaveTextContent(
      formatFieldMessage(
        characterBuilderDependentChoiceMessages.parentChoiceSelected({
          selectedOptionLabel: 'Drow',
          kind: DEPENDENT_CHOICE_KINDS.heritage,
        }),
      ),
    )
  })

  itAxe('has no axe accessibility violations', async () => {
    const context = createElfContext()
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      species: { speciesId: elf.id },
    }
    const { container } = renderSpeciesStep({ context, draft })

    await expectNoAxeViolations(container)
  })
})
