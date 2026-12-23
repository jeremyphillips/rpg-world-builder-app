import { afterEach, describe, expect, it, vi } from 'vitest'
import { useState } from 'react'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { itAxe } from '@rpg/ui/test-utils'

import {
  applyBuilderGraphChange,
  collectActiveCharacterGrants,
  createEmptyCharacterBuilderDraft,
  indexCharacterBuildCatalog,
  presentBuilderGraphChangeProposal,
  resolveCharacterBuild,
  resolveFeatPickerItems,
  resolveFeatPickerPoolHasIneligible,
  type BuilderGraphChange,
  type BuilderGraphProposal,
  type CharacterBuildResolution,
} from '@rpg/contracts'

import { loadSeedClasses } from '@rpg/catalog/classes'
import { loadSeedFeats } from '@rpg/catalog/feats'
import { loadSeedSpecies } from '@rpg/catalog/species'
import { createPopulatedStandaloneBuilderContextFixture } from '../../../../lib/fixtures/character-builder-fixtures'
import {
  clearBuilderFormContinueHandlersForTests,
  runBuilderFormContinueHandler,
} from '../../../../lib/builder/builder-form-continue-registry'
import { createFeatsStepPaladinExclusiveBranchFixture } from '../../../../lib/feats/feats-step.fixtures'
import type { BuilderSessionGraphResult } from '../../../../session/apply-builder-session-edit.lib'
import { CharacterBuilderGraphChangeConfirmationModal } from '../../shell/chrome/character-builder-graph-change-confirmation-modal'
import { FeatsStep } from './feats-step'

const SRD_RULESET = 'srd-cc-5.2.1'

function createHumanFighterResolution(level = 1) {
  const context = createPopulatedStandaloneBuilderContextFixture({
    catalog: {
      species: loadSeedSpecies(SRD_RULESET),
      classes: loadSeedClasses(SRD_RULESET),
      subclasses: [],
      spells: [],
      equipment: [],
      skillProficiencies: [],
      organizations: [],
      feats: loadSeedFeats(SRD_RULESET),
      languages: [],
    },
  })
  const catalogIndex = indexCharacterBuildCatalog(context.catalog)
  const human = catalogIndex.species.get('srd-cc-5.2.1:human')
  const fighter = catalogIndex.classes.get('srd-cc-5.2.1:fighter')
  const draft = {
    ...createEmptyCharacterBuilderDraft(),
    species: { speciesId: human?.id },
    class: { classId: fighter?.id, level },
    abilities: {
      method: 'manual' as const,
      scores: { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 },
    },
  }
  const resolution = resolveCharacterBuild(draft, context)
  return { context, draft, resolution, catalogIndex, fighter, human }
}

function resolveOriginOccurrence(
  draft: ReturnType<typeof createHumanFighterResolution>['draft'],
  catalogIndex: ReturnType<typeof createHumanFighterResolution>['catalogIndex'],
  context: ReturnType<typeof createHumanFighterResolution>['context'],
) {
  const characterClass = draft.class.classId
    ? catalogIndex.classes.get(draft.class.classId)
    : undefined
  const cohort = collectActiveCharacterGrants({
    draft,
    catalogIndex,
    characterClass,
    buildContext: context,
  })
  const row = cohort.find(
    (entry) =>
      entry.grant.kind === 'featChoice' &&
      entry.sources[0]?.kind === 'speciesTrait' &&
      entry.sources[0]?.grantId === 'versatile',
  )
  if (!row || row.grant.kind !== 'featChoice') {
    throw new Error('origin feat occurrence missing')
  }
  return row
}

function FeatsStepGraphModalHarness({
  resolution,
  applyGraphChange,
}: {
  resolution: CharacterBuildResolution
  applyGraphChange: (
    change: Parameters<NonNullable<Parameters<typeof FeatsStep>[0]['applyGraphChange']>>[0],
  ) => BuilderSessionGraphResult
}) {
  const [proposal, setProposal] = useState<BuilderGraphProposal | null>(null)
  const presentation = proposal ? presentBuilderGraphChangeProposal(proposal) : null

  if (resolution.catalog === 'unavailable') return null

  return (
    <>
      <FeatsStep
        resolution={resolution}
        validationIssues={[]}
        applyGraphChange={(change) => {
          const result = applyGraphChange(change)
          if (result.kind === 'proposal') setProposal(result.proposal)
          return result
        }}
        onNavigateToStep={vi.fn()}
        onStepComplete={vi.fn()}
      />
      <CharacterBuilderGraphChangeConfirmationModal
        open={proposal !== null}
        presentation={presentation}
        onOpenChange={(open) => {
          if (!open) setProposal(null)
        }}
        onConfirm={() => setProposal(null)}
      />
    </>
  )
}

describe('FeatsStep', () => {
  afterEach(() => {
    clearBuilderFormContinueHandlersForTests()
  })

  it('lists origin and fighting style opportunities for human fighter', () => {
    const { resolution } = createHumanFighterResolution()
    if (resolution.catalog === 'unavailable') throw new Error('catalog unavailable')

    const applyGraphChange = vi.fn(() => ({ kind: 'committed' as const, draft: resolution.draft }))

    render(
      <FeatsStep
        resolution={resolution}
        validationIssues={[]}
        applyGraphChange={applyGraphChange}
        onNavigateToStep={vi.fn()}
        onStepComplete={vi.fn()}
      />,
    )

    expect(screen.getByRole('heading', { name: /^Feats$/i })).toBeInTheDocument()
    expect(screen.getByText(/0 \/ 2 chosen/i)).toBeInTheDocument()
    expect(screen.getByRole('region', { name: /Origin, Human species trait/i })).toBeInTheDocument()
    expect(
      screen.getByRole('region', { name: /Fighting Style, Fighter class/i }),
    ).toBeInTheDocument()
  })

  it('opens the feat picker and Change shows Replace without Remove first', async () => {
    const user = userEvent.setup()
    const { resolution, draft, context, catalogIndex } = createHumanFighterResolution()
    if (resolution.catalog === 'unavailable') throw new Error('catalog unavailable')

    const occurrence = resolveOriginOccurrence(draft, catalogIndex, context)
    const alertId = 'srd-cc-5.2.1:alert'
    const choiceSetId = `species:srd-cc-5.2.1:human:trait:versatile:grant:origin-feat`
    const draftWithAlert = {
      ...draft,
      choiceSelections: {
        [choiceSetId]: [alertId],
      },
      featConfigurations: {
        [occurrence.key]: { kind: 'simple' as const },
      },
    }
    const resolutionWithAlert = resolveCharacterBuild(draftWithAlert, context)
    if (resolutionWithAlert.catalog === 'unavailable') throw new Error('catalog unavailable')

    const applyGraphChange = vi.fn(() => ({
      kind: 'committed' as const,
      draft: draftWithAlert,
    }))

    render(
      <FeatsStep
        resolution={resolutionWithAlert}
        validationIssues={[]}
        applyGraphChange={applyGraphChange}
        onNavigateToStep={vi.fn()}
        onStepComplete={vi.fn()}
      />,
    )

    await user.click(screen.getByRole('button', { name: /^Change$/i }))
    const dialog = await waitFor(() => screen.getByRole('dialog'))
    await waitFor(() => expect(within(dialog).getByText('Skilled')).toBeInTheDocument())
    expect(within(dialog).getAllByRole('button', { name: /^Replace$/i }).length).toBeGreaterThan(0)
    expect(applyGraphChange).not.toHaveBeenCalled()
  })

  it('hides Eligible and All tabs for the four-option Origin pool', async () => {
    const user = userEvent.setup()
    const { resolution, draft, context, catalogIndex } = createHumanFighterResolution()
    if (resolution.catalog === 'unavailable') throw new Error('catalog unavailable')

    const occurrence = resolveOriginOccurrence(draft, catalogIndex, context)
    if (occurrence.grant.kind !== 'featChoice') throw new Error('expected feat choice grant')
    const choiceSet =
      resolution.choices.status === 'ready'
        ? resolution.choices.choiceSets.find((set) => set.id.includes('origin-feat'))
        : undefined
    expect(choiceSet).toBeDefined()

    const items = resolveFeatPickerItems({
      draft,
      context,
      catalogIndex,
      occurrence,
      grant: occurrence.grant,
      orderedFeatOccurrences: [occurrence],
      choiceSet: choiceSet!,
      selectedIds: [],
    })
    expect(resolveFeatPickerPoolHasIneligible(items)).toBe(false)

    render(
      <FeatsStep
        resolution={resolution}
        validationIssues={[]}
        applyGraphChange={vi.fn(() => ({ kind: 'unchanged' as const }))}
        onNavigateToStep={vi.fn()}
        onStepComplete={vi.fn()}
      />,
    )

    await user.click(screen.getAllByRole('button', { name: /Add feat/i })[0]!)
    const dialog = screen.getByRole('dialog')
    expect(within(dialog).queryByRole('tab', { name: /^Eligible$/i })).not.toBeInTheDocument()
    expect(within(dialog).queryByRole('tab', { name: /^All$/i })).not.toBeInTheDocument()
  })

  it('replacing configured Magic Initiate produces a graph proposal with configuration loss', () => {
    const { context, draft, catalogIndex } = createHumanFighterResolution()
    const occurrence = resolveOriginOccurrence(draft, catalogIndex, context)
    const magicInitiateId = 'srd-cc-5.2.1:magic-initiate'
    const skilledId = 'srd-cc-5.2.1:skilled'
    const choiceSetId = `species:srd-cc-5.2.1:human:trait:versatile:grant:origin-feat`
    const draftWithMagicInitiate = {
      ...draft,
      choiceSelections: {
        [choiceSetId]: [magicInitiateId],
      },
      featConfigurations: {
        [occurrence.key]: {
          kind: 'magicInitiate' as const,
          list: 'wizard' as const,
          castingAbility: 'int' as const,
        },
      },
    }

    const result = applyBuilderGraphChange(draftWithMagicInitiate, context, {
      type: 'setFeatSelection',
      occurrenceKey: occurrence.key,
      featId: skilledId,
    })
    expect(result.status).toBe('proposal')
    if (result.status !== 'proposal') return

    const presentation = presentBuilderGraphChangeProposal(result.proposal)
    expect(presentation.headline).toContain('Magic Initiate')
    expect(
      presentation.lossGroups.some((group) => group.lines.some((line) => line.includes('wizard'))),
    ).toBe(true)
  })

  it('applies the ASI inline editor from its Apply control', async () => {
    const user = userEvent.setup()
    const { resolution } = createHumanFighterResolution(4)
    if (resolution.catalog === 'unavailable') throw new Error('catalog unavailable')

    const applyGraphChange = vi.fn(() => ({ kind: 'committed' as const, draft: resolution.draft }))

    render(
      <FeatsStep
        resolution={resolution}
        validationIssues={[]}
        applyGraphChange={applyGraphChange}
        onNavigateToStep={vi.fn()}
        onStepComplete={vi.fn()}
      />,
    )

    const asiRegion = screen.getByRole('region', { name: /General, Fighter class, level 4/i })
    await user.click(within(asiRegion).getByRole('button', { name: /Improve ability scores/i }))
    await user.click(within(asiRegion).getByRole('button', { name: /^Apply$/i }))
    expect(applyGraphChange).toHaveBeenCalled()
    expect(within(asiRegion).queryByRole('button', { name: /^Apply$/i })).not.toBeInTheDocument()
  })

  it('cancels the ASI inline editor without committing graph changes', async () => {
    const user = userEvent.setup()
    const { resolution } = createHumanFighterResolution(4)
    if (resolution.catalog === 'unavailable') throw new Error('catalog unavailable')

    const applyGraphChange = vi.fn(() => ({ kind: 'committed' as const, draft: resolution.draft }))

    render(
      <FeatsStep
        resolution={resolution}
        validationIssues={[]}
        applyGraphChange={applyGraphChange}
        onNavigateToStep={vi.fn()}
        onStepComplete={vi.fn()}
      />,
    )

    const asiRegion = screen.getByRole('region', { name: /General, Fighter class, level 4/i })
    await user.click(within(asiRegion).getByRole('button', { name: /Improve ability scores/i }))
    await user.click(within(asiRegion).getByRole('button', { name: /^Cancel$/i }))
    expect(applyGraphChange).not.toHaveBeenCalled()
    expect(within(asiRegion).queryByRole('button', { name: /^Apply$/i })).not.toBeInTheDocument()
  })

  it('renders Paladin exclusive Fighting Style branch buttons', () => {
    const { resolution } = createFeatsStepPaladinExclusiveBranchFixture()
    if (resolution.catalog === 'unavailable') throw new Error('catalog unavailable')

    render(
      <FeatsStep
        resolution={resolution}
        validationIssues={[]}
        applyGraphChange={vi.fn(() => ({ kind: 'unchanged' as const }))}
        onNavigateToStep={vi.fn()}
        onStepComplete={vi.fn()}
      />,
    )

    expect(screen.getByRole('button', { name: /Blessed Warrior/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Choose Fighting Style feat/i })).toBeInTheDocument()
  })

  it('surfaces the graph confirmation modal when replacing configured Magic Initiate', async () => {
    const user = userEvent.setup()
    const { context, draft, catalogIndex } = createHumanFighterResolution()
    const occurrence = resolveOriginOccurrence(draft, catalogIndex, context)
    const magicInitiateId = 'srd-cc-5.2.1:magic-initiate'
    const choiceSetId = `species:srd-cc-5.2.1:human:trait:versatile:grant:origin-feat`
    const draftWithMagicInitiate = {
      ...draft,
      choiceSelections: {
        [choiceSetId]: [magicInitiateId],
      },
      featConfigurations: {
        [occurrence.key]: {
          kind: 'magicInitiate' as const,
          list: 'wizard' as const,
          castingAbility: 'int' as const,
        },
      },
    }
    const resolutionWithMagicInitiate = resolveCharacterBuild(draftWithMagicInitiate, context)
    if (resolutionWithMagicInitiate.catalog === 'unavailable')
      throw new Error('catalog unavailable')

    const applyGraphChange = vi.fn((change: BuilderGraphChange): BuilderSessionGraphResult => {
      const result = applyBuilderGraphChange(draftWithMagicInitiate, context, change)
      if (result.status === 'proposal') {
        return { kind: 'proposal', proposal: result.proposal }
      }
      if (result.status === 'committed') {
        return { kind: 'committed', draft: result.draft }
      }
      if (result.status === 'resolution_unavailable') {
        return { kind: 'resolution_unavailable' }
      }
      if (result.status === 'reconciliation_failed') {
        return { kind: 'reconciliation_failed' }
      }
      return { kind: 'unchanged' }
    })

    render(
      <FeatsStepGraphModalHarness
        resolution={resolutionWithMagicInitiate}
        applyGraphChange={applyGraphChange}
      />,
    )

    const originRegion = screen.getByRole('region', { name: /Origin, Human species trait/i })
    await user.click(within(originRegion).getByRole('button', { name: /^Change$/i }))
    const pickerDialog = await waitFor(() => screen.getByRole('dialog', { name: /Choose/i }))
    await waitFor(() => expect(within(pickerDialog).getByText('Skilled')).toBeInTheDocument())
    const replaceButtons = within(pickerDialog).getAllByRole('button', { name: /^Replace$/i })
    expect(replaceButtons.length).toBeGreaterThan(0)
    await user.click(replaceButtons[0]!)

    await waitFor(() =>
      expect(applyGraphChange).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'setFeatSelection',
          occurrenceKey: occurrence.key,
        }),
      ),
    )

    const replaceChange = applyGraphChange.mock.calls.find(
      ([change]) => change.type === 'setFeatSelection',
    )?.[0]
    expect(replaceChange).toMatchObject({ type: 'setFeatSelection', occurrenceKey: occurrence.key })
    const graphResult = applyBuilderGraphChange(draftWithMagicInitiate, context, replaceChange!)
    expect(graphResult.status).toBe('proposal')
    if (graphResult.status !== 'proposal') return
    const presentation = presentBuilderGraphChangeProposal(graphResult.proposal)
    const confirmationDialog = await waitFor(() => {
      const dialogs = screen.getAllByRole('dialog')
      const graphDialog = dialogs.find((dialog) =>
        within(dialog).queryByText(presentation.headline),
      )
      if (!graphDialog) {
        throw new Error('graph confirmation dialog not open')
      }
      return graphDialog
    })
    const lossLine = presentation.lossGroups.flatMap((group) => group.lines)[0]
    expect(lossLine).toBeDefined()
    expect(within(confirmationDialog).getByText(lossLine!)).toBeInTheDocument()
  })

  it('registers a feats continue handler that applies a valid inline editor then advances', async () => {
    const user = userEvent.setup()
    const { resolution } = createHumanFighterResolution(4)
    if (resolution.catalog === 'unavailable') throw new Error('catalog unavailable')

    const onStepComplete = vi.fn()
    const applyGraphChange = vi.fn(() => ({ kind: 'committed' as const, draft: resolution.draft }))

    render(
      <FeatsStep
        resolution={resolution}
        validationIssues={[]}
        applyGraphChange={applyGraphChange}
        onNavigateToStep={vi.fn()}
        onStepComplete={onStepComplete}
      />,
    )

    expect(runBuilderFormContinueHandler('feats')).toBeTypeOf('function')

    await user.click(screen.getByRole('button', { name: /Improve ability scores/i }))
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /^Apply$/i })).toBeInTheDocument()
    })

    onStepComplete.mockClear()
    await runBuilderFormContinueHandler('feats')?.()
    expect(applyGraphChange).toHaveBeenCalled()
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: /^Apply$/i })).not.toBeInTheDocument()
    })
    expect(onStepComplete).toHaveBeenCalled()
  })

  it('blocks continue while the feat picker is open', async () => {
    const user = userEvent.setup()
    const { resolution } = createHumanFighterResolution()
    if (resolution.catalog === 'unavailable') throw new Error('catalog unavailable')
    const onStepComplete = vi.fn()

    render(
      <FeatsStep
        resolution={resolution}
        validationIssues={[]}
        applyGraphChange={vi.fn(() => ({ kind: 'unchanged' as const }))}
        onNavigateToStep={vi.fn()}
        onStepComplete={onStepComplete}
      />,
    )

    await user.click(screen.getAllByRole('button', { name: /Add feat/i })[0]!)
    await runBuilderFormContinueHandler('feats')?.()
    expect(onStepComplete).not.toHaveBeenCalled()
  })

  itAxe('has no axe violations for partial human fighter feats step', async () => {
    const { resolution } = createHumanFighterResolution()
    if (resolution.catalog === 'unavailable') throw new Error('catalog unavailable')

    const { container } = render(
      <FeatsStep
        resolution={resolution}
        validationIssues={[]}
        applyGraphChange={vi.fn(() => ({ kind: 'unchanged' as const }))}
        onNavigateToStep={vi.fn()}
        onStepComplete={vi.fn()}
      />,
    )

    await expect(container).toBeInTheDocument()
  })
})
