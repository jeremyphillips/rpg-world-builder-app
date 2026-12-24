import { describe, expect, it, vi } from 'vitest'

vi.mock('@/features/vocabulary', async (importOriginal) => ({
  ...(await importOriginal()),
  useDamageTypeVocabulary: vi.fn(() => ({ vocabulary: undefined })),
  useSenseVocabulary: vi.fn(() => ({ vocabulary: undefined })),
}))
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expectNoAxeViolations, itAxe } from '@rpg/ui/test-utils'

import {
  characterBuilderStepSelectionMessages,
  characterBuilderValidationMessages,
  createEmptyCharacterBuilderDraft,
  DEFAULT_CONTENT_CAMPAIGN_ACCESS,
  formatFieldMessage,
  getSpeciesHeritageKindLabel,
  resolveCharacterBuild,
} from '@rpg/contracts'

import { pickClass, pickSubclassesForClass } from '@/test/fixtures/pick'
import { createStandaloneBuilderContextFixture } from '../../../../../../lib/fixtures/character-builder-fixtures'
import { populatedBuilderCatalog } from '@/test/fixtures/factories/additional/character-build-catalog'

import { heritageChoiceKey } from '@rpg/contracts'

import { pickSpecies } from '@/test/fixtures/pick'

import type { BuilderStepSessionMutations } from '../../../../../../session/builder-step-session-mutations.types'

import { BuilderCatalogSelectionStep } from '../builder-catalog-selection-step'
import { useClassCatalogSelectionConfig } from '../../../class/use-class-catalog-selection-config'
import { useSpeciesCatalogSelectionConfig } from '../../../species/use-species-catalog-selection-config'

type BuilderSessionGraphResult = ReturnType<BuilderStepSessionMutations['applyGraphChange']>

function unchangedGraphChange(): BuilderSessionGraphResult {
  return { kind: 'unchanged' }
}

function mockApplyGraphChange(
  implementation: BuilderStepSessionMutations['applyGraphChange'] = () => unchangedGraphChange(),
) {
  return vi.fn(implementation) as BuilderStepSessionMutations['applyGraphChange']
}

const fighter = pickClass('fighter')
const STALE = formatFieldMessage(characterBuilderStepSelectionMessages.staleOptionsChanged())

function getSheetScrollport(dialog: HTMLElement): HTMLElement {
  const viewport = dialog.querySelector('.overflow-y-auto')
  if (!(viewport instanceof HTMLElement)) {
    throw new Error('expected sheet scrollport')
  }
  return viewport
}

function trackScrollTop(element: HTMLElement, initial = 0) {
  let current = initial
  Object.defineProperty(element, 'scrollTop', {
    configurable: true,
    get: () => current,
    set: (value: number) => {
      current = value
    },
  })
  return {
    get: () => current,
    set: (value: number) => {
      current = value
    },
  }
}

function renderClassCatalogStep(
  options: {
    draft?: ReturnType<typeof createEmptyCharacterBuilderDraft>
    graphChangeProposalOpen?: boolean
    graphChangeFeedback?: { kind: 'reconciliation_failed' } | null
    onDismissGraphChangeFeedback?: () => void
    applyGraphChange?: BuilderStepSessionMutations['applyGraphChange']
  } = {},
) {
  const context = createStandaloneBuilderContextFixture({
    catalog: { ...populatedBuilderCatalog, classes: [fighter] },
  })
  const draft = options.draft ?? createEmptyCharacterBuilderDraft()
  const resolution = resolveCharacterBuild(draft, context)
  if (resolution.catalog === 'unavailable') {
    throw new Error('catalog unavailable')
  }
  const applyGraphChange = options.applyGraphChange ?? mockApplyGraphChange()

  function Harness() {
    const config = useClassCatalogSelectionConfig({
      resolution,
      applyGraphChange,
    })
    return (
      <BuilderCatalogSelectionStep
        resolution={resolution}
        validationIssues={[]}
        applyGraphChange={applyGraphChange}
        graphChangeProposalOpen={options.graphChangeProposalOpen ?? false}
        graphChangeFeedback={options.graphChangeFeedback ?? null}
        onDismissGraphChangeFeedback={options.onDismissGraphChangeFeedback}
        config={config}
      />
    )
  }

  return render(<Harness />)
}

describe('BuilderCatalogSelectionStep', () => {
  it('restores focus to the details trigger when the sheet is closed', async () => {
    const user = userEvent.setup()
    renderClassCatalogStep({
      draft: {
        ...createEmptyCharacterBuilderDraft(),
        class: { classId: fighter.id, level: 1 },
      },
    })

    const details = screen.getByRole('button', { name: 'Details for Fighter' })
    await user.click(details)
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(details).toHaveFocus()
  })

  it('restores focus to the details trigger when the sheet is closed with Escape', async () => {
    const user = userEvent.setup()
    renderClassCatalogStep({
      draft: {
        ...createEmptyCharacterBuilderDraft(),
        class: { classId: fighter.id, level: 1 },
      },
    })

    const details = screen.getByRole('button', { name: 'Details for Fighter' })
    await user.click(details)
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(details).toHaveFocus()
  })

  it('restores focus to the explore subclasses trigger when the explore sheet closes', async () => {
    const user = userEvent.setup()
    const baseSubclass = pickSubclassesForClass('fighter')[0]!
    const altSubclass = {
      ...baseSubclass,
      id: `${baseSubclass.id}:alt`,
      slug: `${baseSubclass.slug}-alt`,
      name: 'Explore Alt Subclass',
    }
    const context = createStandaloneBuilderContextFixture({
      catalog: {
        ...populatedBuilderCatalog,
        classes: [fighter],
        subclasses: [baseSubclass, altSubclass],
      },
    })
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: fighter.id, level: 1 as const },
    }
    const resolution = resolveCharacterBuild(draft, context)
    if (resolution.catalog === 'unavailable') throw new Error('catalog unavailable')
    const applyGraphChange = mockApplyGraphChange()

    function Harness() {
      const config = useClassCatalogSelectionConfig({
        resolution,
        applyGraphChange,
      })
      return (
        <BuilderCatalogSelectionStep
          resolution={resolution}
          validationIssues={[]}
          applyGraphChange={applyGraphChange}
          graphChangeProposalOpen={false}
          config={config}
        />
      )
    }

    render(<Harness />)

    const explore = screen.getByRole('button', { name: 'Explore subclasses' })
    await user.click(explore)
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(explore).toHaveFocus()
  })

  it('restores focus to the explore subclasses trigger when the explore sheet closes with Escape', async () => {
    const user = userEvent.setup()
    const champion =
      pickSubclassesForClass('fighter').find((entry) => entry.slug === 'champion') ??
      pickSubclassesForClass('fighter')[0]!
    const context = createStandaloneBuilderContextFixture({
      catalog: {
        ...populatedBuilderCatalog,
        classes: [fighter],
        subclasses: [champion],
      },
    })
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: fighter.id, level: 1 as const },
    }
    const resolution = resolveCharacterBuild(draft, context)
    if (resolution.catalog === 'unavailable') throw new Error('catalog unavailable')
    const applyGraphChange = mockApplyGraphChange()

    function Harness() {
      const config = useClassCatalogSelectionConfig({
        resolution,
        applyGraphChange,
      })
      return (
        <BuilderCatalogSelectionStep
          resolution={resolution}
          validationIssues={[]}
          applyGraphChange={applyGraphChange}
          graphChangeProposalOpen={false}
          config={config}
        />
      )
    }

    render(<Harness />)

    const explore = screen.getByRole('button', { name: 'Explore subclasses' })
    await user.click(explore)
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(explore).toHaveFocus()
  })

  it('returns to the explore subclasses trigger after inner detail when the list had multiple options', async () => {
    const user = userEvent.setup()
    const baseSubclass = pickSubclassesForClass('fighter')[0]!
    const altSubclass = {
      ...baseSubclass,
      id: `${baseSubclass.id}:alt`,
      slug: `${baseSubclass.slug}-alt`,
      name: 'Explore Alt Subclass',
    }
    const context = createStandaloneBuilderContextFixture({
      catalog: {
        ...populatedBuilderCatalog,
        classes: [fighter],
        subclasses: [baseSubclass, altSubclass],
      },
    })
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: fighter.id, level: 1 as const },
    }
    const resolution = resolveCharacterBuild(draft, context)
    if (resolution.catalog === 'unavailable') throw new Error('catalog unavailable')
    const applyGraphChange = mockApplyGraphChange()

    function Harness() {
      const config = useClassCatalogSelectionConfig({
        resolution,
        applyGraphChange,
      })
      return (
        <BuilderCatalogSelectionStep
          resolution={resolution}
          validationIssues={[]}
          applyGraphChange={applyGraphChange}
          graphChangeProposalOpen={false}
          config={config}
        />
      )
    }

    render(<Harness />)

    const explore = screen.getByRole('button', { name: 'Explore subclasses' })
    await user.click(explore)
    const dialog = screen.getByRole('dialog')
    const detailsButtons = within(dialog).getAllByRole('button', { name: /^Details for / })
    const firstDetails = detailsButtons[0]!
    await user.click(firstDetails)
    await user.click(screen.getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(explore).toHaveFocus()
  })

  it('restores explore subclass list scroll and focus when Back returns from inner detail', async () => {
    const user = userEvent.setup()
    const baseSubclass = pickSubclassesForClass('fighter')[0]!
    const altSubclass = {
      ...baseSubclass,
      id: `${baseSubclass.id}:alt`,
      slug: `${baseSubclass.slug}-alt`,
      name: 'Explore Alt Subclass',
    }
    const context = createStandaloneBuilderContextFixture({
      catalog: {
        ...populatedBuilderCatalog,
        classes: [fighter],
        subclasses: [baseSubclass, altSubclass],
      },
    })
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: fighter.id, level: 1 as const },
    }
    const resolution = resolveCharacterBuild(draft, context)
    if (resolution.catalog === 'unavailable') throw new Error('catalog unavailable')
    const applyGraphChange = mockApplyGraphChange()

    function Harness() {
      const config = useClassCatalogSelectionConfig({
        resolution,
        applyGraphChange,
      })
      return (
        <BuilderCatalogSelectionStep
          resolution={resolution}
          validationIssues={[]}
          applyGraphChange={applyGraphChange}
          graphChangeProposalOpen={false}
          config={config}
        />
      )
    }

    render(<Harness />)

    await user.click(screen.getByRole('button', { name: 'Explore subclasses' }))
    const dialog = screen.getByRole('dialog')
    const scrollport = getSheetScrollport(dialog)
    const scroll = trackScrollTop(scrollport, 128)
    const detailsButtons = within(dialog).getAllByRole('button', { name: /^Details for / })
    const listDetails = detailsButtons[0]!

    await user.click(listDetails)
    expect(screen.getByRole('button', { name: 'Back to subclasses' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Back to subclasses' }))
    expect(within(screen.getByRole('dialog')).getByText('Explore subclasses')).toBeInTheDocument()
    expect(scroll.get()).toBe(128)
    await waitFor(() =>
      expect(
        within(screen.getByRole('dialog')).getByRole('button', { name: 'Details for Champion' }),
      ).toHaveFocus(),
    )
  })

  it('hides the step description after a parent is committed', () => {
    renderClassCatalogStep({
      draft: {
        ...createEmptyCharacterBuilderDraft(),
        class: { classId: fighter.id, level: 1 },
      },
    })

    expect(screen.queryByText(/Choose your character's class/i)).not.toBeInTheDocument()
  })

  it('surfaces stale confirmation feedback on the step surface', () => {
    const onDismiss = vi.fn()
    renderClassCatalogStep({
      draft: {
        ...createEmptyCharacterBuilderDraft(),
        class: { classId: fighter.id, level: 1 },
      },
      graphChangeFeedback: { kind: 'reconciliation_failed' },
      onDismissGraphChangeFeedback: onDismiss,
    })

    expect(screen.getByText(STALE)).toBeInTheDocument()
    expect(onDismiss).toHaveBeenCalledOnce()
  })

  it('closes comparison only after a successful child select', async () => {
    const user = userEvent.setup()
    const applyGraphChange = mockApplyGraphChange()
    const subclasses = pickSubclassesForClass('fighter')
    const champion = subclasses.find((entry) => entry.slug === 'champion') ?? subclasses[0]!
    const battleMaster = {
      ...champion,
      id: `${champion.id.split(':')[0]}:battle-master`,
      slug: 'battle-master',
      name: 'Battle Master',
    }
    const context = createStandaloneBuilderContextFixture({
      catalog: {
        ...populatedBuilderCatalog,
        classes: [fighter],
        subclasses: [champion, battleMaster],
      },
    })
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: fighter.id, level: 3 as const, subclassId: champion.id },
    }
    const resolution = resolveCharacterBuild(draft, context)
    if (resolution.catalog === 'unavailable') throw new Error('catalog unavailable')

    function Harness() {
      const config = useClassCatalogSelectionConfig({
        resolution,
        applyGraphChange,
      })
      return (
        <BuilderCatalogSelectionStep
          resolution={resolution}
          validationIssues={[]}
          applyGraphChange={applyGraphChange}
          graphChangeProposalOpen={false}
          config={config}
        />
      )
    }

    render(<Harness />)

    await user.click(screen.getByRole('button', { name: 'Change subclass for Champion' }))
    expect(screen.getByRole('heading', { name: 'Change subclass' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Select Battle Master' }))
    expect(applyGraphChange).toHaveBeenCalled()
    expect(screen.getByRole('heading', { name: 'Change subclass' })).toBeInTheDocument()
  })

  it('hides restricted subclass names from parent change comparison', async () => {
    const user = userEvent.setup()
    const subclasses = pickSubclassesForClass('fighter')
    const champion = subclasses.find((entry) => entry.slug === 'champion') ?? subclasses[0]!
    const battleMaster = {
      ...champion,
      id: `${champion.id.split(':')[0]}:battle-master`,
      slug: 'battle-master',
      name: 'Battle Master',
    }
    const restrictedChampion = {
      ...champion,
      campaignAccess: {
        ...DEFAULT_CONTENT_CAMPAIGN_ACCESS,
        visibilityMode: 'dm_only' as const,
      },
    }
    const wizard = pickClass('wizard')
    const context = createStandaloneBuilderContextFixture({
      catalog: {
        ...populatedBuilderCatalog,
        classes: [fighter, wizard],
        subclasses: [restrictedChampion, battleMaster],
      },
    })
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: fighter.id, level: 3 as const, subclassId: champion.id },
    }
    const resolution = resolveCharacterBuild(draft, context)
    if (resolution.catalog === 'unavailable') throw new Error('catalog unavailable')

    const applyGraphChange = mockApplyGraphChange()

    function Harness() {
      const config = useClassCatalogSelectionConfig({
        resolution,
        applyGraphChange,
      })
      return (
        <BuilderCatalogSelectionStep
          resolution={resolution}
          validationIssues={[]}
          applyGraphChange={applyGraphChange}
          graphChangeProposalOpen={false}
          config={config}
        />
      )
    }

    render(<Harness />)

    await user.click(screen.getByRole('button', { name: /Change class for Fighter/i }))
    expect(screen.queryByText(champion.name)).not.toBeInTheDocument()
    expect(
      screen.getByText(
        formatFieldMessage(characterBuilderValidationMessages.subclassUnavailable()),
      ),
    ).toBeInTheDocument()
  })

  it('offers remove repair for an invalid saved subclass id', () => {
    const invalidSubclassId = `${fighter.id.split(':')[0]}:phantom-subclass`
    renderClassCatalogStep({
      draft: {
        ...createEmptyCharacterBuilderDraft(),
        class: { classId: fighter.id, level: 3 as const, subclassId: invalidSubclassId },
      },
    })

    expect(screen.getByText(/Your selected subclass is no longer available\./i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Remove' })).toBeInTheDocument()
    expect(screen.queryByText(/phantom-subclass/i)).not.toBeInTheDocument()
  })

  it('keeps invalid subclass repair visible when no playable subclass options exist', () => {
    const invalidSubclassId = `${fighter.id.split(':')[0]}:phantom-subclass`
    const context = createStandaloneBuilderContextFixture({
      catalog: { ...populatedBuilderCatalog, classes: [fighter], subclasses: [] },
    })
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: fighter.id, level: 3 as const, subclassId: invalidSubclassId },
    }
    const resolution = resolveCharacterBuild(draft, context)
    if (resolution.catalog === 'unavailable') throw new Error('catalog unavailable')

    const applyGraphChange = mockApplyGraphChange()

    function Harness() {
      const config = useClassCatalogSelectionConfig({
        resolution,
        applyGraphChange,
      })
      return (
        <BuilderCatalogSelectionStep
          resolution={resolution}
          validationIssues={[]}
          applyGraphChange={applyGraphChange}
          graphChangeProposalOpen={false}
          config={config}
        />
      )
    }

    render(<Harness />)

    expect(screen.getByText(/Remove it to continue\./i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Remove' })).toBeInTheDocument()
  })

  it('offers remove repair for an invalid saved heritage id', () => {
    const elf = pickSpecies('elf')
    const heritageKey = heritageChoiceKey(elf.id)
    const context = createStandaloneBuilderContextFixture({
      catalog: { ...populatedBuilderCatalog, species: [elf] },
    })
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      species: { speciesId: elf.id, heritageId: 'restricted' },
      choiceSelections: { [heritageKey]: ['restricted'] },
    }
    const resolution = resolveCharacterBuild(draft, context)
    if (resolution.catalog === 'unavailable') throw new Error('catalog unavailable')

    const applyGraphChange = mockApplyGraphChange()

    function Harness() {
      const config = useSpeciesCatalogSelectionConfig({
        resolution,
        applyGraphChange,
      })
      return (
        <BuilderCatalogSelectionStep
          resolution={resolution}
          validationIssues={[]}
          applyGraphChange={applyGraphChange}
          graphChangeProposalOpen={false}
          config={config}
        />
      )
    }

    render(<Harness />)

    expect(screen.getByText(/Your selected lineage is no longer available\./i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Remove' })).toBeInTheDocument()
    expect(screen.queryByText(/restricted/i)).not.toBeInTheDocument()
  })

  it('offers remove repair when subclassing rules are disabled but draft retains subclass id', () => {
    const subclasses = pickSubclassesForClass('fighter')
    const champion = subclasses.find((entry) => entry.slug === 'champion') ?? subclasses[0]!
    const baseContext = createStandaloneBuilderContextFixture({
      catalog: { ...populatedBuilderCatalog, classes: [fighter], subclasses },
    })
    const context = {
      ...baseContext,
      characterCreationRules: {
        ...baseContext.characterCreationRules,
        subclasses: { enabled: false },
      },
    }
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: fighter.id, level: 3 as const, subclassId: champion.id },
    }
    const resolution = resolveCharacterBuild(draft, context)
    if (resolution.catalog === 'unavailable') throw new Error('catalog unavailable')

    const applyGraphChange = mockApplyGraphChange()

    function Harness() {
      const config = useClassCatalogSelectionConfig({
        resolution,
        applyGraphChange,
      })
      return (
        <BuilderCatalogSelectionStep
          resolution={resolution}
          validationIssues={[]}
          applyGraphChange={applyGraphChange}
          graphChangeProposalOpen={false}
          config={config}
        />
      )
    }

    render(<Harness />)

    expect(screen.getByText(/Your selected subclass is no longer available\./i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Remove' })).toBeInTheDocument()
    expect(screen.queryByText(champion.name)).not.toBeInTheDocument()
  })

  it('offers remove repair when heritage choose is greater than one but a stored id remains', () => {
    const elf = pickSpecies('elf')
    const multipleElf = { ...elf, heritage: { ...elf.heritage!, choose: 2 } }
    const heritageKey = heritageChoiceKey(elf.id)
    const context = createStandaloneBuilderContextFixture({
      catalog: { ...populatedBuilderCatalog, species: [multipleElf] },
    })
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      species: { speciesId: elf.id, heritageId: 'restricted' },
      choiceSelections: { [heritageKey]: ['restricted'] },
    }
    const resolution = resolveCharacterBuild(draft, context)
    if (resolution.catalog === 'unavailable') throw new Error('catalog unavailable')

    const applyGraphChange = mockApplyGraphChange()

    function Harness() {
      const config = useSpeciesCatalogSelectionConfig({
        resolution,
        applyGraphChange,
      })
      return (
        <BuilderCatalogSelectionStep
          resolution={resolution}
          validationIssues={[]}
          applyGraphChange={applyGraphChange}
          graphChangeProposalOpen={false}
          config={config}
        />
      )
    }

    render(<Harness />)

    expect(
      screen.getByText(/The builder can’t yet handle multiple choices for Elven Lineage\./i),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/We couldn't verify your choice for Elven Lineage\./i),
    ).toBeInTheDocument()
    expect(screen.getByText(/Remove it to continue\./i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Remove' })).toBeInTheDocument()
    expect(screen.queryByText(/restricted/i)).not.toBeInTheDocument()
  })

  it('offers remove repair when committed species has no heritage block but a stored id remains', () => {
    const elf = pickSpecies('elf')
    const { heritage: _heritage, ...elfWithoutHeritageBlock } = elf
    const heritageKey = heritageChoiceKey(elf.id)
    const context = createStandaloneBuilderContextFixture({
      catalog: { ...populatedBuilderCatalog, species: [elfWithoutHeritageBlock] },
    })
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      species: { speciesId: elf.id, heritageId: 'high-elf' },
      choiceSelections: { [heritageKey]: ['high-elf'] },
    }
    const resolution = resolveCharacterBuild(draft, context)
    if (resolution.catalog === 'unavailable') throw new Error('catalog unavailable')

    const applyGraphChange = mockApplyGraphChange()

    function Harness() {
      const config = useSpeciesCatalogSelectionConfig({
        resolution,
        applyGraphChange,
      })
      return (
        <BuilderCatalogSelectionStep
          resolution={resolution}
          validationIssues={[]}
          applyGraphChange={applyGraphChange}
          graphChangeProposalOpen={false}
          config={config}
        />
      )
    }

    render(<Harness />)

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
  })

  itAxe('browse grid has no axe violations', async () => {
    const { container } = renderClassCatalogStep()
    await expectNoAxeViolations(container)
  })
})
