import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useCallback, useMemo, useState } from 'react'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expectNoAxeViolations, itAxe } from '@rpg/ui/test-utils'

import {
  characterBuilderStepSelectionMessages,
  createEmptyCharacterBuilderDraft,
  DEFAULT_SYSTEM_RULESET_ID,
  formatFieldMessage,
  getSpeciesHeritageKindLabel,
  heritageChoiceKey,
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
  applyGraphChange = vi.fn(() => unchangedGraphResult),
  graphChangeProposalOpen = false,
}: {
  context: CharacterBuildContext
  draft?: CharacterBuilderDraft
  applyGraphChange?: (change: BuilderGraphChange) => BuilderSessionGraphResult
  graphChangeProposalOpen?: boolean
}) {
  const resolution = resolveCharacterBuild(draft, context)

  return render(
    <SpeciesStep
      resolution={resolution}
      validationIssues={[]}
      applyGraphChange={applyGraphChange}
      graphChangeProposalOpen={graphChangeProposalOpen}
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
      if (change.type === 'setHeritage') {
        setDraft((current) => ({
          ...current,
          species: { ...current.species, heritageId: change.heritageId },
          choiceSelections: change.heritageId
            ? { ...current.choiceSelections, [change.choiceSetId]: [change.heritageId] }
            : current.choiceSelections,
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
      graphChangeProposalOpen={false}
    />
  )
}

describe('SpeciesStep', () => {
  beforeEach(() => {
    if (!HTMLElement.prototype.scrollIntoView) {
      HTMLElement.prototype.scrollIntoView = vi.fn()
    }
  })

  it('selects a species when Select is pressed', async () => {
    const user = userEvent.setup()
    const applyGraphChange = vi.fn(() => unchangedGraphResult)
    const context = createDwarfContext()

    renderSpeciesStep({ context, applyGraphChange })

    await user.click(screen.getByRole('button', { name: 'Select Dwarf' }))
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
    await user.click(screen.getByRole('button', { name: 'Details for Elf' }))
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

  it('surfaces remove repair for stored heritage when multiple choices are unsupported', async () => {
    const user = userEvent.setup()
    const context = createElfContext()
    const multiple = { ...elf, heritage: { ...elf.heritage!, choose: 2 } }
    const applyGraphChange = vi.fn(() => unchangedGraphResult)
    renderSpeciesStep({
      context: { ...context, catalog: { ...context.catalog, species: [multiple] } },
      draft: {
        ...createEmptyCharacterBuilderDraft(),
        species: { speciesId: elf.id, heritageId: 'restricted' },
        choiceSelections: { [heritageChoiceKey(elf.id)]: ['restricted'] },
      },
      applyGraphChange,
    })
    expect(
      screen.getByText('The builder can’t yet handle multiple choices for Elven Lineage.'),
    ).toBeVisible()
    expect(
      screen.getByText(/We couldn't verify your choice for Elven Lineage\./i),
    ).toBeInTheDocument()
    expect(screen.getByText(/Remove it to continue\./i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Remove' })).toBeInTheDocument()
    expect(screen.queryByText(/restricted/i)).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Remove' }))
    expect(applyGraphChange).toHaveBeenCalledWith({
      type: 'setHeritage',
      heritageId: undefined,
      choiceSetId: heritageChoiceKey(elf.id),
    })
  })

  it('surfaces remove repair when committed species has no heritage block but a stored id remains', async () => {
    const user = userEvent.setup()
    const context = createElfContext()
    const { heritage: _heritage, ...elfWithoutHeritageBlock } = elf
    const applyGraphChange = vi.fn(() => unchangedGraphResult)
    renderSpeciesStep({
      context: { ...context, catalog: { ...context.catalog, species: [elfWithoutHeritageBlock] } },
      draft: {
        ...createEmptyCharacterBuilderDraft(),
        species: { speciesId: elf.id, heritageId: 'high-elf' },
        choiceSelections: { [heritageChoiceKey(elf.id)]: ['high-elf'] },
      },
      applyGraphChange,
    })
    expect(
      screen.getByText(
        formatFieldMessage(
          characterBuilderStepSelectionMessages.choiceForGroupVerifyFailed({
            group: getSpeciesHeritageKindLabel(),
          }),
        ),
      ),
    ).toBeInTheDocument()
    expect(screen.getByText(/Remove it to continue\./i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Remove' })).toBeInTheDocument()
    expect(screen.queryByText(/high elf/i)).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Remove' }))
    expect(applyGraphChange).toHaveBeenCalledWith({
      type: 'setHeritage',
      heritageId: undefined,
      choiceSetId: heritageChoiceKey(elf.id),
    })
  })

  it('hides the heritage region when species has no heritage and no stored child id', () => {
    const context = createDwarfContext()
    renderSpeciesStep({
      context,
      draft: {
        ...createEmptyCharacterBuilderDraft(),
        species: { speciesId: dwarfWithTraits.id },
      },
    })
    expect(screen.queryByRole('button', { name: 'Remove' })).not.toBeInTheDocument()
    expect(
      screen.queryByText(
        formatFieldMessage(
          characterBuilderStepSelectionMessages.choiceForGroupVerifyFailed({
            group: getSpeciesHeritageKindLabel(),
          }),
        ),
      ),
    ).not.toBeInTheDocument()
  })

  it('opens details without changing selection', async () => {
    const user = userEvent.setup()
    const applyGraphChange = vi.fn()
    const context = createDwarfContext()

    renderSpeciesStep({ context, applyGraphChange })

    await user.click(screen.getByRole('button', { name: 'Details for Dwarf' }))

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
    await user.click(screen.getByRole('button', { name: 'Details for Dragonborn' }))

    expect(useDamageTypeVocabulary).toHaveBeenCalledWith(context.rulesScope.campaignId)
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveTextContent('Grave Frost damage type')
    expect(dialog).toHaveTextContent('Grave Frost resistance')
  })

  it('selects from the sheet and closes it', async () => {
    const user = userEvent.setup()
    const applyGraphChange = vi.fn(() => ({
      kind: 'committed' as const,
      draft: createEmptyCharacterBuilderDraft(),
    }))
    const context = createDwarfContext()

    renderSpeciesStep({ context, applyGraphChange })

    await user.click(screen.getByRole('button', { name: 'Details for Dwarf' }))
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Select species' }),
    )

    expect(applyGraphChange).toHaveBeenCalledWith({
      type: 'setSpecies',
      speciesId: 'srd-cc-5.2.1:dwarf',
    })
    expect(screen.queryByRole('heading', { name: 'Traits' })).not.toBeInTheDocument()
  })

  it('clears committed heritage from the overflow remove action', async () => {
    const user = userEvent.setup()
    const applyGraphChange = vi.fn(() => ({
      kind: 'committed' as const,
      draft: createEmptyCharacterBuilderDraft(),
    }))
    const context = createElfContext()

    render(
      <StatefulSpeciesStep
        context={context}
        initialDraft={{
          ...createEmptyCharacterBuilderDraft(),
          species: { speciesId: elf.id, heritageId: 'high-elf' },
          choiceSelections: { [heritageChoiceKey(elf.id)]: ['high-elf'] },
        }}
        applyGraphChangeSpy={applyGraphChange}
      />,
    )

    await user.click(screen.getByRole('button', { name: /More actions for High Elf/i }))
    await user.click(screen.getByRole('menuitem', { name: 'Remove lineage' }))
    expect(applyGraphChange).toHaveBeenCalledWith({
      type: 'setHeritage',
      heritageId: undefined,
      choiceSetId: heritageChoiceKey(elf.id),
    })
  })

  it('shows heritage options after species commit and writes setHeritage on select', async () => {
    const user = userEvent.setup()
    const applyGraphChange = vi.fn(() => ({
      kind: 'committed' as const,
      draft: createEmptyCharacterBuilderDraft(),
    }))
    const context = createElfContext()

    render(<StatefulSpeciesStep context={context} applyGraphChangeSpy={applyGraphChange} />)

    await user.click(screen.getByRole('button', { name: 'Select Elf' }))
    expect(screen.getByRole('heading', { name: 'Elven Lineage (optional)' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Select High Elf' }))
    expect(applyGraphChange).toHaveBeenCalledWith({
      type: 'setHeritage',
      heritageId: 'high-elf',
      choiceSetId: heritageChoiceKey(elf.id),
    })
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
