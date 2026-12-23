import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expectNoAxeViolations, itAxe } from '@rpg/ui/test-utils'

import {
  characterBuilderStepReadinessMessages,
  createEmptyCharacterBuilderDraft,
  formatFieldMessage,
  resolutionChoiceSets,
  resolveCharacterBuild,
} from '@rpg/contracts'
import { resolveCharacterBuildPreviewFixture } from '@/test/fixtures/character-build-preview'

import { BUILDER_STEP_CHOOSE_CLASS_PROMPT_ACTION_LABEL } from '../../../../lib/builder/builder-step-choose-class-prompt.lib'
import {
  createSpellsStepContextFixture,
  createSpellsStepMagicInitiateFighterFixture,
  spellsStepWizardCantrips,
  spellsStepWizardClass,
} from '../../../../lib/spells/spells-step.fixtures'
import {
  SPELLS_CHOOSE_CLASS_PROMPT_DESCRIPTION,
  SPELLS_CHOOSE_CLASS_PROMPT_HEADING,
} from '../../../../lib/spells/spells-step.lib'
import { SpellsStep } from './spells-step'

const context = createSpellsStepContextFixture()

const fighterNonCasterMessage = formatFieldMessage(
  characterBuilderStepReadinessMessages.spellsNotApplicableNoSpellcasting({
    className: 'Fighter',
  }),
)

describe('SpellsStep', () => {
  it('shows the choose-class prompt before a class is selected', async () => {
    const user = userEvent.setup()
    const onNavigateToStep = vi.fn()
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
    }

    render(
      <SpellsStep
        resolution={resolveCharacterBuild(draft, context)}
        validationIssues={[]}
        applyChoiceSelection={() => undefined}
        onNavigateToStep={onNavigateToStep}
      />,
    )

    expect(screen.getByText(SPELLS_CHOOSE_CLASS_PROMPT_HEADING)).toBeInTheDocument()
    expect(screen.getByText(SPELLS_CHOOSE_CLASS_PROMPT_DESCRIPTION)).toBeInTheDocument()
    expect(screen.queryByText(fighterNonCasterMessage)).not.toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: BUILDER_STEP_CHOOSE_CLASS_PROMPT_ACTION_LABEL }),
    )

    expect(onNavigateToStep).toHaveBeenCalledWith('class')
  })

  it('renders Magic Initiate cantrip and level-1 choices for a configured non-caster', () => {
    const { resolution } = createSpellsStepMagicInitiateFighterFixture()

    render(
      <SpellsStep
        resolution={resolution}
        validationIssues={[]}
        applyChoiceSelection={() => undefined}
        onNavigateToStep={vi.fn()}
      />,
    )

    expect(screen.queryByText(fighterNonCasterMessage)).not.toBeInTheDocument()
    expect(screen.getByText('Spellcasting ability')).toBeInTheDocument()
    expect(screen.getByText('Intelligence')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add cantrip' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: '1st-Level Spells' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add spell' })).toBeInTheDocument()
    expect(screen.getByText('0 / 2 chosen')).toBeInTheDocument()
    expect(screen.getByText('0 / 1 chosen')).toBeInTheDocument()
    expect(screen.queryByText('Prepared spells')).not.toBeInTheDocument()
  })

  it('shows not-applicable copy for non-caster classes', () => {
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: 'srd-cc-5.2.1:fighter', level: 1 as const },
    }

    render(
      <SpellsStep
        resolution={resolveCharacterBuild(draft, context)}
        validationIssues={[]}
        applyChoiceSelection={() => undefined}
        onNavigateToStep={vi.fn()}
      />,
    )

    expect(screen.getByText(fighterNonCasterMessage)).toBeInTheDocument()
  })

  it('renders spellcasting summary and cantrip choices for a wizard', () => {
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: spellsStepWizardClass.id, level: 1 as const },
      abilities: {
        method: 'standard-array' as const,
        scores: { str: 8, dex: 14, con: 13, int: 15, wis: 12, cha: 10 },
      },
    }
    const { resolution } = resolveCharacterBuildPreviewFixture(draft, context)

    render(
      <SpellsStep
        resolution={resolution}
        validationIssues={[]}
        applyChoiceSelection={() => undefined}
        onNavigateToStep={vi.fn()}
      />,
    )

    expect(screen.getByText('Spellcasting ability')).toBeInTheDocument()
    expect(screen.getByText('Intelligence')).toBeInTheDocument()
    expect(screen.getByText('Spell save DC')).toBeInTheDocument()
    expect(screen.getByText('12')).toBeInTheDocument()
    expect(screen.getByText('+4')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add cantrip' })).toBeInTheDocument()
  })

  it('persists cantrip selections through draft.choiceSelections', async () => {
    const user = userEvent.setup()
    const applyChoiceSelection = vi.fn()
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: spellsStepWizardClass.id, level: 1 as const },
    }
    const resolution = resolveCharacterBuild(draft, context)
    const cantripChoiceSetId = resolutionChoiceSets(resolution)!.find(
      (choiceSet) => choiceSet.choiceType === 'cantrip',
    )!.id

    render(
      <SpellsStep
        resolution={resolution}
        validationIssues={[]}
        applyChoiceSelection={applyChoiceSelection}
        onNavigateToStep={vi.fn()}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Add cantrip' }))
    await user.click(screen.getAllByRole('button', { name: 'Add' })[0]!)

    expect(applyChoiceSelection).toHaveBeenCalledWith(cantripChoiceSetId, [
      spellsStepWizardCantrips[0]!.id,
    ])
  })

  it('shows Edit when the cantrip ChoiceSet is full and keeps the drawer trigger enabled', () => {
    const baseDraft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: spellsStepWizardClass.id, level: 1 as const },
    }
    const baseResolution = resolveCharacterBuild(baseDraft, context)
    const cantripChoiceSetId = resolutionChoiceSets(baseResolution)!.find(
      (choiceSet) => choiceSet.choiceType === 'cantrip',
    )!.id
    const draft = {
      ...baseDraft,
      choiceSelections: {
        [cantripChoiceSetId]: spellsStepWizardCantrips.map((spell) => spell.id),
      },
    }

    render(
      <SpellsStep
        resolution={resolveCharacterBuild(draft, context)}
        validationIssues={[]}
        applyChoiceSelection={() => undefined}
        onNavigateToStep={vi.fn()}
      />,
    )

    const editButton = screen.getByRole('button', { name: 'Edit' })
    expect(editButton).toBeEnabled()
    expect(screen.queryByText('Selection full')).not.toBeInTheDocument()
  })

  itAxe('has no axe accessibility violations for a wizard draft', async () => {
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: spellsStepWizardClass.id, level: 1 as const },
    }

    const { container } = render(
      <SpellsStep
        resolution={resolveCharacterBuild(draft, context)}
        validationIssues={[]}
        applyChoiceSelection={() => undefined}
        onNavigateToStep={vi.fn()}
      />,
    )

    await expectNoAxeViolations(container)
  })
})
