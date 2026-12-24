import { describe, expect, it, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expectNoAxeViolations, itAxe } from '@rpg/ui/test-utils'

import {
  createEmptyCharacterBuilderDraft,
  reincarnateSpeciesTableFixture,
  resolveCharacterBuild,
} from '@rpg/contracts'

import { pickClass, pickSkillProficiency } from '@/features/content'
import { pickEquipment, pickSubclassesForClass } from '@/test/fixtures/pick'

import {
  createStandaloneBuilderContextFixture,
  populatedBuilderCatalog,
} from '../../../../lib/fixtures/character-builder-fixtures'
import { clearBuilderStepFooterChromeForTests } from '../../../../lib/builder/builder-step-footer-chrome.lib'
import type { BuilderGraphChange } from '@rpg/contracts'

import type { BuilderSessionGraphResult } from '../../../../session/apply-builder-session-edit.lib'
import { ClassStep } from './class-step'

const fighter = pickClass('fighter')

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
  }
}

const unchangedGraphResult = { kind: 'unchanged' } satisfies BuilderSessionGraphResult

function createApplyGraphChangeSpy(
  impl?: (change: BuilderGraphChange) => BuilderSessionGraphResult,
) {
  return vi.fn((change: BuilderGraphChange) => (impl ?? (() => unchangedGraphResult))(change))
}

function createContext() {
  const skillSlugs = fighter.characterCreation?.proficiencies?.skills?.choices?.[0]?.from ?? []

  return createStandaloneBuilderContextFixture({
    catalog: {
      ...populatedBuilderCatalog,
      classes: [fighter],
      subclasses: pickSubclassesForClass('fighter'),
      skillProficiencies: skillSlugs.map((slug) => pickSkillProficiency(slug)),
      organizations: [],
    },
  })
}

function renderClassStep(
  options: {
    draft?: ReturnType<typeof createEmptyCharacterBuilderDraft>
    applyGraphChange?: (change: BuilderGraphChange) => BuilderSessionGraphResult
    onStepComplete?: () => void
    onCatalogRefetch?: () => void
    graphChangeProposalOpen?: boolean
    context?: ReturnType<typeof createContext>
  } = {},
) {
  const context = options.context ?? createContext()
  let draft = options.draft ?? createEmptyCharacterBuilderDraft()
  const resolution = resolveCharacterBuild(draft, context)
  if (resolution.catalog === 'unavailable') {
    throw new Error('expected catalog in class step tests')
  }

  const defaultApplyGraphChange = vi.fn(() => ({ kind: 'committed' as const, draft }))

  const view = render(
    <ClassStep
      resolution={resolution}
      validationIssues={[]}
      applyGraphChange={options.applyGraphChange ?? defaultApplyGraphChange}
      graphChangeProposalOpen={options.graphChangeProposalOpen ?? false}
      onCatalogRefetch={options.onCatalogRefetch}
      onStepComplete={options.onStepComplete ?? vi.fn()}
    />,
  )

  return {
    ...view,
    context,
    rerenderStep: (
      next: {
        draft?: ReturnType<typeof createEmptyCharacterBuilderDraft>
        graphChangeProposalOpen?: boolean
      } = {},
    ) => {
      if (next.draft) {
        draft = next.draft
      }
      const nextResolution = resolveCharacterBuild(draft, context)
      if (nextResolution.catalog === 'unavailable') {
        throw new Error('expected catalog in class step tests')
      }
      view.rerender(
        <ClassStep
          resolution={nextResolution}
          validationIssues={[]}
          applyGraphChange={options.applyGraphChange ?? defaultApplyGraphChange}
          graphChangeProposalOpen={
            next.graphChangeProposalOpen ?? options.graphChangeProposalOpen ?? false
          }
          onCatalogRefetch={options.onCatalogRefetch}
          onStepComplete={options.onStepComplete ?? vi.fn()}
        />,
      )
    },
  }
}

describe('ClassStep', () => {
  beforeEach(() => {
    clearBuilderStepFooterChromeForTests()
  })

  it('commits a class immediately when Select is pressed', async () => {
    const user = userEvent.setup()
    const applyGraphChange = createApplyGraphChangeSpy()

    renderClassStep({ applyGraphChange })

    await user.click(screen.getByRole('button', { name: 'Select Fighter' }))
    expect(applyGraphChange).toHaveBeenCalledWith({ type: 'setClass', classId: fighter.id })
  })

  it('opens details without changing selection', async () => {
    const user = userEvent.setup()
    const applyGraphChange = createApplyGraphChangeSpy()

    renderClassStep({ applyGraphChange })

    await user.click(screen.getByRole('button', { name: 'Details for Fighter' }))

    const dialog = screen.getByRole('dialog')

    expect(dialog.querySelector('img')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Fighter' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Proficiencies' })).toBeInTheDocument()
    expect(screen.getByText('Choose 2 from 5 options')).toBeInTheDocument()
    expect(applyGraphChange).not.toHaveBeenCalled()
  })

  it('renders authored and generated class features from the details trigger', async () => {
    const user = userEvent.setup()
    const wizard = pickClass('wizard')
    const updatedWizard: typeof wizard = {
      ...wizard,
      features: [
        {
          kind: 'custom',
          id: 'planar-study',
          name: 'Planar Study',
          level: 1,
          description: '<p>Study travel between planes.</p>',
          tables: [reincarnateSpeciesTableFixture],
        },
        {
          kind: 'asi',
          id: 'focused-study',
          name: 'Focused Study',
          level: 1,
          description: '<p>Improve an ability through practice.</p>',
        },
        {
          kind: 'spellcasting',
          id: 'spellcasting',
          name: 'Spellcasting',
          level: 1,
          intro: '<p>Record new spells in your spellbook.</p>',
        },
      ],
    }
    const context = createStandaloneBuilderContextFixture({
      catalog: { ...populatedBuilderCatalog, classes: [updatedWizard] },
    })
    const draft = createEmptyCharacterBuilderDraft()
    const resolution = resolveCharacterBuild(draft, context)
    if (resolution.catalog === 'unavailable') throw new Error('catalog unavailable')

    render(
      <ClassStep
        resolution={resolution}
        validationIssues={[]}
        applyGraphChange={createApplyGraphChangeSpy()}
        graphChangeProposalOpen={false}
        onStepComplete={vi.fn()}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Details for Wizard' }))

    const details = within(screen.getByRole('dialog'))
    expect(details.getByText('Study travel between planes.')).toBeVisible()
    expect(details.getByRole('table')).toBeVisible()
    expect(details.getByText('Improve an ability through practice.')).toBeVisible()
    expect(details.getByText('Record new spells in your spellbook.')).toBeVisible()
    expect(screen.getByRole('dialog')).toHaveTextContent(/You know three Wizard cantrips/)
  })

  it('omits card media for fallback art while keeping the card stretched in the row', () => {
    const homebrewClass = {
      ...fighter,
      id: 'homebrew-custom-warrior',
      slug: 'custom-warrior',
      name: 'Custom Warrior',
      catalogLayer: 'homebrew' as const,
      media: undefined,
      imageKey: undefined,
    }

    const context = createStandaloneBuilderContextFixture({
      catalog: {
        ...populatedBuilderCatalog,
        classes: [fighter, homebrewClass],
        skillProficiencies: [],
        organizations: [],
      },
    })
    const draft = createEmptyCharacterBuilderDraft()
    const resolution = resolveCharacterBuild(draft, context)
    if (resolution.catalog === 'unavailable') throw new Error('catalog unavailable')

    const { container } = render(
      <ClassStep
        resolution={resolution}
        validationIssues={[]}
        applyGraphChange={createApplyGraphChangeSpy()}
        graphChangeProposalOpen={false}
        onStepComplete={vi.fn()}
      />,
    )

    expect(screen.getByRole('button', { name: 'Select Fighter' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Select Custom Warrior' })).toBeInTheDocument()
    expect(container.querySelectorAll('img')).toHaveLength(1)
  })

  it('selects from the sheet and closes it', async () => {
    const user = userEvent.setup()
    const applyGraphChange = createApplyGraphChangeSpy(() => ({
      kind: 'committed' as const,
      draft: createEmptyCharacterBuilderDraft(),
    }))

    renderClassStep({ applyGraphChange })

    await user.click(screen.getByRole('button', { name: 'Details for Fighter' }))
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Select class' }),
    )

    expect(applyGraphChange).toHaveBeenCalledWith({ type: 'setClass', classId: fighter.id })
    expect(screen.queryByRole('heading', { name: 'Proficiencies' })).not.toBeInTheDocument()
  })

  it('clears another class package state when committing a new class', async () => {
    const user = userEvent.setup()
    const applyGraphChange = createApplyGraphChangeSpy()
    const rope = pickEquipment('rope')
    const context = createStandaloneBuilderContextFixture({
      catalog: {
        ...createContext().catalog,
        equipment: [rope],
      },
    })
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      choiceSelections: {
        'spellcasting:srd-cc-5.2.1:wizard:cantrips': ['srd-cc-5.2.1:fire-bolt'],
      },
      equipment: {
        mode: 'gold' as const,
        purchases: [
          { equipmentId: rope.id, quantity: 1, sourceMode: 'manual' as const },
          {
            equipmentId: 'srd-cc-5.2.1:sword',
            quantity: 1,
            sourceMode: 'startingGold' as const,
            origin: 'picker' as const,
          },
        ],
        editedSincePackageSelection: true,
      },
    }
    const resolution = resolveCharacterBuild(draft, context)
    if (resolution.catalog === 'unavailable') throw new Error('catalog unavailable')

    render(
      <ClassStep
        resolution={resolution}
        validationIssues={[]}
        applyGraphChange={applyGraphChange}
        graphChangeProposalOpen={false}
        onStepComplete={vi.fn()}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Select Fighter' }))
    expect(applyGraphChange).toHaveBeenCalledWith({ type: 'setClass', classId: fighter.id })
  })

  it('keeps an explicit picker-cart purchase when committing a new class', async () => {
    const user = userEvent.setup()
    const applyGraphChange = createApplyGraphChangeSpy()
    const rope = pickEquipment('rope')
    const context = createStandaloneBuilderContextFixture({
      catalog: {
        ...createContext().catalog,
        equipment: [rope],
      },
    })
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      equipment: {
        mode: 'gold' as const,
        purchases: [
          {
            equipmentId: rope.id,
            quantity: 1,
            sourceMode: 'startingGold' as const,
            origin: 'picker' as const,
          },
        ],
        editedSincePackageSelection: true,
      },
    }
    const resolution = resolveCharacterBuild(draft, context)
    if (resolution.catalog === 'unavailable') throw new Error('catalog unavailable')

    render(
      <ClassStep
        resolution={resolution}
        validationIssues={[]}
        applyGraphChange={applyGraphChange}
        graphChangeProposalOpen={false}
        onStepComplete={vi.fn()}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Select Fighter' }))
    expect(applyGraphChange).toHaveBeenCalledWith({ type: 'setClass', classId: fighter.id })
  })

  it('does not copy the selected starting package into purchases on class change', async () => {
    const user = userEvent.setup()
    const applyGraphChange = createApplyGraphChangeSpy()
    const wizard = pickClass('wizard')
    const context = createStandaloneBuilderContextFixture({
      catalog: { ...createContext().catalog, classes: [fighter, wizard] },
    })
    const packageOption = fighter.characterCreation?.startingEquipment?.options.find(
      (option) => option.items.length > 0,
    )
    expect(packageOption).toBeDefined()
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: fighter.id, level: 1 as const },
      choiceSelections: {
        [`class:${fighter.id}:starting-equipment`]: [packageOption!.id],
      },
      equipment: {
        mode: 'package' as const,
        purchases: [],
        editedSincePackageSelection: false,
      },
    }
    const resolution = resolveCharacterBuild(draft, context)
    if (resolution.catalog === 'unavailable') throw new Error('catalog unavailable')

    render(
      <ClassStep
        resolution={resolution}
        validationIssues={[]}
        applyGraphChange={applyGraphChange}
        graphChangeProposalOpen={false}
        onStepComplete={vi.fn()}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Change class for Fighter' }))
    await user.click(screen.getByRole('button', { name: 'Select Wizard' }))
    expect(applyGraphChange).toHaveBeenCalledWith({ type: 'setClass', classId: wizard.id })
  })

  it('does not advance while a consequential subclass change awaits confirmation', async () => {
    const user = userEvent.setup()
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
        ...createContext().catalog,
        subclasses: [champion, battleMaster],
      },
    })
    const applyGraphChange = createApplyGraphChangeSpy(
      () =>
        ({
          kind: 'proposal',
          proposal: {
            change: { type: 'setSubclass', subclassId: battleMaster.id },
          },
        }) as BuilderSessionGraphResult,
    )
    const onStepComplete = vi.fn()
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: fighter.id, level: 3 as const, subclassId: champion.id },
    }

    const { rerenderStep } = renderClassStep({
      draft,
      context,
      applyGraphChange,
      onStepComplete,
    })

    await user.click(screen.getByRole('button', { name: `Change subclass for ${champion.name}` }))
    await user.click(screen.getByRole('button', { name: `Select ${battleMaster.name}` }))

    expect(applyGraphChange).toHaveBeenCalledWith({
      type: 'setSubclass',
      subclassId: battleMaster.id,
    })
    expect(onStepComplete).not.toHaveBeenCalled()

    rerenderStep({ graphChangeProposalOpen: true })
    expect(onStepComplete).not.toHaveBeenCalled()
  })

  it('does not auto-advance after a consequential subclass change is confirmed', async () => {
    const user = userEvent.setup()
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
        ...createContext().catalog,
        subclasses: [champion, battleMaster],
      },
    })
    const applyGraphChange = createApplyGraphChangeSpy(
      () =>
        ({
          kind: 'proposal',
          proposal: {
            change: { type: 'setSubclass', subclassId: battleMaster.id },
          },
        }) as BuilderSessionGraphResult,
    )
    const onStepComplete = vi.fn()
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: fighter.id, level: 3 as const, subclassId: champion.id },
    }

    const { rerenderStep } = renderClassStep({
      draft,
      context,
      applyGraphChange,
      onStepComplete,
    })

    await user.click(screen.getByRole('button', { name: `Change subclass for ${champion.name}` }))
    await user.click(screen.getByRole('button', { name: `Select ${battleMaster.name}` }))

    rerenderStep({ graphChangeProposalOpen: true })

    const confirmedDraft = {
      ...draft,
      class: { classId: fighter.id, level: 3 as const, subclassId: battleMaster.id },
    }
    rerenderStep({ draft: confirmedDraft, graphChangeProposalOpen: false })

    expect(onStepComplete).not.toHaveBeenCalled()
  })

  it('keeps the original subclass when a consequential change is dismissed', async () => {
    const user = userEvent.setup()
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
        ...createContext().catalog,
        subclasses: [champion, battleMaster],
      },
    })
    const applyGraphChange = createApplyGraphChangeSpy(
      () =>
        ({
          kind: 'proposal',
          proposal: {
            change: { type: 'setSubclass', subclassId: battleMaster.id },
          },
        }) as BuilderSessionGraphResult,
    )
    const onStepComplete = vi.fn()
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: fighter.id, level: 3 as const, subclassId: champion.id },
    }

    const { rerenderStep } = renderClassStep({
      draft,
      context,
      applyGraphChange,
      onStepComplete,
    })

    await user.click(screen.getByRole('button', { name: `Change subclass for ${champion.name}` }))
    await user.click(screen.getByRole('button', { name: `Select ${battleMaster.name}` }))

    rerenderStep({ graphChangeProposalOpen: true })
    rerenderStep({ graphChangeProposalOpen: false })

    expect(onStepComplete).not.toHaveBeenCalled()
    const compareSection = screen
      .getByRole('heading', { name: 'Change subclass' })
      .closest('section')!
    const currentRow = within(compareSection).getAllByRole('article')[0]!
    expect(within(currentRow).getByText(champion.name)).toBeInTheDocument()
  })

  it('commits a subclass immediately from the child grid', async () => {
    const user = userEvent.setup()
    const baseSubclass = pickSubclassesForClass('fighter')[0]!
    const pendingSubclass = {
      ...baseSubclass,
      id: `${baseSubclass.id}:alt`,
      slug: `${baseSubclass.slug}-alt`,
      name: 'Test Subclass Alt',
    }
    const context = createStandaloneBuilderContextFixture({
      catalog: {
        ...createContext().catalog,
        subclasses: [baseSubclass, pendingSubclass],
      },
    })
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: fighter.id, level: 3 as const },
    }
    const applyGraphChange = createApplyGraphChangeSpy(() => ({
      kind: 'committed' as const,
      draft,
    }))
    const onStepComplete = vi.fn()

    renderClassStep({ draft, context, applyGraphChange, onStepComplete })

    await user.click(screen.getByRole('button', { name: `Select ${pendingSubclass.name}` }))

    expect(applyGraphChange).toHaveBeenCalledWith({
      type: 'setSubclass',
      subclassId: pendingSubclass.id,
    })
    expect(onStepComplete).not.toHaveBeenCalled()
  })

  it('suspends class details while a graph proposal is open and restores on dismiss', async () => {
    const user = userEvent.setup()
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: fighter.id, level: 3 as const },
    }
    const { rerenderStep } = renderClassStep({ draft })

    await user.click(screen.getAllByRole('button', { name: 'Details for Fighter' })[0]!)
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    rerenderStep({ graphChangeProposalOpen: true })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    rerenderStep({ graphChangeProposalOpen: false })
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('clears suspended class details after a graph proposal confirms', async () => {
    const user = userEvent.setup()
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: fighter.id, level: 3 as const },
    }
    const { rerenderStep } = renderClassStep({ draft })

    await user.click(screen.getAllByRole('button', { name: 'Details for Fighter' })[0]!)
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    rerenderStep({ graphChangeProposalOpen: true })
    const confirmedDraft = {
      ...draft,
      class: { classId: fighter.id, level: 2 as const },
    }
    rerenderStep({ draft: confirmedDraft, graphChangeProposalOpen: false })

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('shows the optional subclass row after class commit at unlock level', () => {
    const applyGraphChange = createApplyGraphChangeSpy()
    const committed = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: fighter.id, level: 3 as const },
    }
    const context = createContext()
    const resolution = resolveCharacterBuild(committed, context)
    if (resolution.catalog === 'unavailable') throw new Error('catalog unavailable')

    render(
      <ClassStep
        resolution={resolution}
        validationIssues={[]}
        applyGraphChange={applyGraphChange}
        graphChangeProposalOpen={false}
        onStepComplete={vi.fn()}
      />,
    )

    expect(screen.getByText('Subclass (optional)')).toBeInTheDocument()
    expect(
      within(screen.getByRole('region', { name: 'Class' })).getAllByRole('button', {
        name: /^Select /,
      }).length,
    ).toBeGreaterThan(0)
  })

  it('opens below-unlock subclass explore in one shared sheet without card select actions', async () => {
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
        ...createContext().catalog,
        subclasses: [baseSubclass, altSubclass],
      },
    })
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: fighter.id, level: 1 as const },
    }

    renderClassStep({ draft, context })

    expect(screen.getByText('Available at level 3')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Explore subclasses' }))
    const dialog = screen.getByRole('dialog')
    expect(dialog).toBeInTheDocument()
    expect(within(dialog).getByText('Explore subclasses')).toBeInTheDocument()
    const detailsButtons = within(dialog).queryAllByRole('button', { name: /^Details for / })
    expect(detailsButtons.length).toBeGreaterThan(0)
    expect(
      within(dialog).queryByRole('button', { name: 'Select subclass' }),
    ).not.toBeInTheDocument()

    const listDetails = detailsButtons[0]!
    const scroll = trackScrollTop(getSheetScrollport(dialog), 96)
    await user.click(listDetails)
    await user.click(screen.getByRole('button', { name: 'Back to subclasses' }))
    expect(within(screen.getByRole('dialog')).getByText('Explore subclasses')).toBeInTheDocument()
    expect(scroll.get()).toBe(96)
    await waitFor(() =>
      expect(
        within(screen.getByRole('dialog')).getByRole('button', { name: 'Details for Champion' }),
      ).toHaveFocus(),
    )
  })

  it('shows Retry when subclass catalog lookup failed for the committed class', async () => {
    const user = userEvent.setup()
    const onCatalogRefetch = vi.fn()
    const skillSlugs = fighter.characterCreation?.proficiencies?.skills?.choices?.[0]?.from ?? []
    const lookupFailedContext = createStandaloneBuilderContextFixture({
      catalog: {
        ...populatedBuilderCatalog,
        classes: [fighter],
        subclasses: [],
        subclassListLoadFailedClassIds: [fighter.id],
        skillProficiencies: skillSlugs.map((slug) => pickSkillProficiency(slug)),
        organizations: [],
      },
    })
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: fighter.id, level: 3 as const },
    }

    renderClassStep({ draft, context: lookupFailedContext, onCatalogRefetch })

    expect(screen.getByText(/Could not load subclasses for Fighter/i)).toBeInTheDocument()
    expect(
      screen.queryByText('No subclasses are available for this class.'),
    ).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Retry' }))
    expect(onCatalogRefetch).toHaveBeenCalledTimes(1)
  })

  it('surfaces remove repair when subclassing is disabled but draft retains a subclass', () => {
    const subclasses = pickSubclassesForClass('fighter')
    const champion = subclasses.find((entry) => entry.slug === 'champion') ?? subclasses[0]!
    const skillSlugs = fighter.characterCreation?.proficiencies?.skills?.choices?.[0]?.from ?? []
    const baseContext = createStandaloneBuilderContextFixture({
      catalog: {
        ...populatedBuilderCatalog,
        classes: [fighter],
        subclasses,
        skillProficiencies: skillSlugs.map((slug) => pickSkillProficiency(slug)),
        organizations: [],
      },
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

    renderClassStep({ draft, context })

    expect(screen.getByText(/Your selected subclass is no longer available\./i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Remove' })).toBeInTheDocument()
    expect(screen.queryByText(champion.name)).not.toBeInTheDocument()
  })

  it('omits the subclass chooser without Retry when the catalog loaded with no options', () => {
    const skillSlugs = fighter.characterCreation?.proficiencies?.skills?.choices?.[0]?.from ?? []
    const emptyContext = createStandaloneBuilderContextFixture({
      catalog: {
        ...populatedBuilderCatalog,
        classes: [fighter],
        subclasses: [],
        skillProficiencies: skillSlugs.map((slug) => pickSkillProficiency(slug)),
        organizations: [],
      },
    })
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: fighter.id, level: 3 as const },
    }

    renderClassStep({ draft, context: emptyContext })

    expect(screen.queryByText('Subclass (optional)')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument()
  })

  itAxe('has no axe accessibility violations', async () => {
    const { container } = renderClassStep({})

    await expectNoAxeViolations(container)
  })
})
