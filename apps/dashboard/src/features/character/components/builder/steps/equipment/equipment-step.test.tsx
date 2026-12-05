import { describe, expect, it, vi, type Mock } from 'vitest'
import { useState } from 'react'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expectNoAxeViolations, itAxe } from '@rpg/ui/test-utils'

import {
  applyEquipmentStepAction,
  buildChoiceSetId,
  createEmptyCharacterBuilderDraft,
  indexCharacterBuildCatalog,
  nestedStartingEquipmentChoiceSetId,
  OPTION_PRESENTATION_PROFICIENCY_AVAILABLE_LABEL,
  resolveCharacterBuild,
  resolveEquipmentAcquisitionBuilderContext,
  startingEquipmentChoiceSetId,
  standardStartingWealthTableId,
  type CharacterBuildContext,
  type CharacterBuilderDraft,
  type EquipmentStepActionResult,
} from '@rpg/contracts'

import { BUILDER_STEP_CHOOSE_CLASS_PROMPT_ACTION_LABEL } from '../../../../lib/builder/builder-step-choose-class-prompt.lib'
import { mergeCharacterBuilderDraft } from '../../../../lib/draft/merge-character-builder-draft'
import type { BuilderStepSessionMutations } from '../../../../session/builder-step-session-mutations.types'
import { createStandaloneBuilderContextFixture } from '../../../../lib/fixtures/character-builder-fixtures'
import {
  equipmentStepBardClassFixture,
  equipmentStepBreastplateFixture,
  equipmentStepCatalogFixture,
  equipmentStepDrumFixture,
  equipmentStepLeatherArmorFixture,
  equipmentStepLuteFixture,
  equipmentStepMonkClassFixture,
  equipmentStepRationsFixture,
} from '../../../../lib/equipment/equipment-step.fixtures'
import {
  EQUIPMENT_CHANGE_PACKAGE_LABEL,
  EQUIPMENT_INCLUDED_TOOL_RELATIONSHIP_GUIDANCE,
  EQUIPMENT_INCLUDED_TOOL_SECTION_LABEL,
  EQUIPMENT_PACKAGE_CUSTOMIZE_LABEL,
  EQUIPMENT_SELECTED_PACKAGE_EYEBROW,
  EQUIPMENT_STEP_BROWSE_LABEL,
  EQUIPMENT_CHOOSE_CLASS_PROMPT_DESCRIPTION,
  EQUIPMENT_CHOOSE_CLASS_PROMPT_HEADING,
  EQUIPMENT_GOLD_OPTION_STARTING_MESSAGE_SHORT,
  EQUIPMENT_INVENTORY_AWAITING_OPTION_MESSAGE,
} from '../../../../lib/equipment/equipment-step.lib'
import {
  EQUIPMENT_PICKER_CANNOT_AFFORD_LABEL,
  EQUIPMENT_PICKER_EXCEEDS_STARTING_BUDGET_LABEL,
} from '../../../equipment/picker/drawer/equipment-picker-drawer.types'
import { EquipmentStep } from './equipment-step'

const context = createStandaloneBuilderContextFixture({
  catalog: equipmentStepCatalogFixture,
})

type EquipmentStepSessionMutations = Pick<
  BuilderStepSessionMutations,
  'applyChoiceSelection' | 'applyEquipmentAction'
>

type EquipmentStepSessionMutationMocks = {
  applyChoiceSelection: Mock<BuilderStepSessionMutations['applyChoiceSelection']>
  applyEquipmentAction: Mock<BuilderStepSessionMutations['applyEquipmentAction']>
}

function createEquipmentStepSessionMutations(
  draft: CharacterBuilderDraft,
  buildContext: CharacterBuildContext = context,
): EquipmentStepSessionMutationMocks {
  const localCatalogIndex = indexCharacterBuildCatalog(buildContext.catalog)
  const acquisitionContext = resolveEquipmentAcquisitionBuilderContext({
    context: buildContext,
    catalogIndex: localCatalogIndex,
    startingWealthTableId: standardStartingWealthTableId(buildContext.rulesetId),
  })
  const applyChoiceSelection = vi.fn<BuilderStepSessionMutations['applyChoiceSelection']>()
  const applyEquipmentAction = vi.fn<BuilderStepSessionMutations['applyEquipmentAction']>(
    (action, options, draftAtAction) =>
      applyEquipmentStepAction({
        draft: draftAtAction ?? draft,
        catalogIndex: localCatalogIndex,
        budget: options?.budget,
        acquisitionContext: options?.acquisitionContext ?? acquisitionContext,
        startingWealth: buildContext.characterCreationRules.startingWealth,
        action,
      }),
  )

  return { applyChoiceSelection, applyEquipmentAction }
}

function equipmentActionOptionsMatcher() {
  return expect.objectContaining({
    acquisitionContext: expect.anything(),
  })
}

function expectNoAppliedEquipmentMutations(
  applyEquipmentAction: Mock<BuilderStepSessionMutations['applyEquipmentAction']>,
) {
  expect(
    applyEquipmentAction.mock.results.some(
      (outcome) => outcome.type === 'return' && outcome.value?.status === 'applied',
    ),
  ).toBe(false)
}

function expectLastEquipmentActionApplied(
  applyEquipmentAction: Mock<BuilderStepSessionMutations['applyEquipmentAction']>,
  patch: Record<string, unknown>,
) {
  const result = applyEquipmentAction.mock.results.at(-1)?.value
  expect(result).toEqual(expect.objectContaining({ status: 'applied' }))
  expect(result.patch).toEqual(expect.objectContaining(patch))
}

function noopEquipmentSessionMutations() {
  return {
    applyChoiceSelection: () => undefined,
    applyEquipmentAction: (): EquipmentStepActionResult => ({
      status: 'invalid',
      issues: [{ code: 'acquisition_context_missing' }],
    }),
  }
}

function renderEquipmentStep(
  draft: CharacterBuilderDraft = {
    ...createEmptyCharacterBuilderDraft(),
    class: { classId: equipmentStepBardClassFixture.id, level: 1 },
  },
  onNavigateToStep = vi.fn(),
) {
  const resolution = resolveCharacterBuild(draft, context)
  const mutations = createEquipmentStepSessionMutations(draft, context)

  return {
    applyChoiceSelection: mutations.applyChoiceSelection,
    applyEquipmentAction: mutations.applyEquipmentAction,
    onNavigateToStep,
    ...render(
      <EquipmentStep
        context={context}
        draft={draft}
        resolution={resolution}
        validationIssues={[]}
        applyChoiceSelection={mutations.applyChoiceSelection}
        applyEquipmentAction={mutations.applyEquipmentAction}
        onNavigateToStep={onNavigateToStep}
      />,
    ),
  }
}

const monkToolChoiceSetId = buildChoiceSetId(
  'class',
  equipmentStepMonkClassFixture.id,
  'class-tools',
)

function renderMonkEquipmentStep(draft: CharacterBuilderDraft, onNavigateToStep = vi.fn()) {
  const monkContext = createStandaloneBuilderContextFixture({
    catalog: equipmentStepCatalogFixture,
  })
  const resolution = resolveCharacterBuild(draft, monkContext)
  const mutations = createEquipmentStepSessionMutations(draft, monkContext)

  return {
    applyChoiceSelection: mutations.applyChoiceSelection,
    applyEquipmentAction: mutations.applyEquipmentAction,
    onNavigateToStep,
    ...render(
      <EquipmentStep
        context={monkContext}
        draft={draft}
        resolution={resolution}
        validationIssues={[]}
        applyChoiceSelection={mutations.applyChoiceSelection}
        applyEquipmentAction={mutations.applyEquipmentAction}
        onNavigateToStep={onNavigateToStep}
      />,
    ),
  }
}

describe('EquipmentStep', () => {
  it('prompts for a class before showing equipment options', async () => {
    const user = userEvent.setup()
    const { onNavigateToStep } = renderEquipmentStep(createEmptyCharacterBuilderDraft())

    expect(screen.getByText(EQUIPMENT_CHOOSE_CLASS_PROMPT_HEADING)).toBeInTheDocument()
    expect(screen.getByText(EQUIPMENT_CHOOSE_CLASS_PROMPT_DESCRIPTION)).toBeInTheDocument()
    expect(screen.getByText('Initiate tier')).toBeInTheDocument()
    expect(screen.getByText('Level 1')).toBeInTheDocument()
    expect(screen.getByText('No benefits')).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: BUILDER_STEP_CHOOSE_CLASS_PROMPT_ACTION_LABEL }),
    )

    expect(onNavigateToStep).toHaveBeenCalledWith('class')
  })

  it('renders package and gold starting equipment options', () => {
    renderEquipmentStep()

    expect(screen.getByText('Standard Equipment')).toBeInTheDocument()
    expect(screen.getByText('Starting Gold')).toBeInTheDocument()
    expect(screen.getByText('Initiate tier')).toBeInTheDocument()
    expect(screen.getByText('Level 1')).toBeInTheDocument()
    expect(screen.getByText('Inventory')).toBeInTheDocument()
    expect(screen.getByText(EQUIPMENT_INVENTORY_AWAITING_OPTION_MESSAGE)).toBeInTheDocument()
  })

  it('selects gold and updates draft equipment mode', async () => {
    const user = userEvent.setup()
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: equipmentStepBardClassFixture.id, level: 1 as const },
    }
    const { applyEquipmentAction } = renderEquipmentStep(draft)
    const choiceSetId = startingEquipmentChoiceSetId(equipmentStepBardClassFixture.id)

    await user.click(screen.getByRole('radio', { name: /^Starting Gold/ }))

    expect(applyEquipmentAction).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: 'select_package',
        optionId: 'starting-gold',
        choiceSetId,
      }),
      equipmentActionOptionsMatcher(),
      draft,
    )
    expectLastEquipmentActionApplied(applyEquipmentAction, {
      choiceSelections: expect.objectContaining({
        [choiceSetId]: ['starting-gold'],
      }),
      equipment: expect.objectContaining({ mode: 'gold' }),
    })
  })

  it('selects standard equipment before nested instrument choice is required', async () => {
    const user = userEvent.setup()
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: equipmentStepBardClassFixture.id, level: 1 as const },
    }
    const { applyEquipmentAction } = renderEquipmentStep(draft)
    const choiceSetId = startingEquipmentChoiceSetId(equipmentStepBardClassFixture.id)

    expect(screen.queryByRole('combobox', { name: 'Musical Instrument' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('radio', { name: /^Standard Equipment/ }))

    expect(applyEquipmentAction).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: 'select_package',
        optionId: 'standard-equipment',
        choiceSetId,
      }),
      equipmentActionOptionsMatcher(),
      draft,
    )
    expectLastEquipmentActionApplied(applyEquipmentAction, {
      choiceSelections: expect.objectContaining({
        [choiceSetId]: ['standard-equipment'],
      }),
      equipment: expect.objectContaining({ mode: 'package' }),
    })
  })

  it('shows nested instrument pick after selecting standard equipment', async () => {
    const user = userEvent.setup()
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: equipmentStepBardClassFixture.id, level: 1 as const },
      choiceSelections: {
        [startingEquipmentChoiceSetId(equipmentStepBardClassFixture.id)]: ['standard-equipment'],
      },
      equipment: {
        mode: 'package' as const,
        purchases: [],
        editedSincePackageSelection: false,
      },
    }
    const { applyChoiceSelection } = renderEquipmentStep(draft)
    const nestedChoiceSetId = nestedStartingEquipmentChoiceSetId(
      equipmentStepBardClassFixture.id,
      'standard-equipment',
      1,
    )

    await user.click(screen.getByRole('combobox', { name: 'Musical Instrument' }))
    await user.keyboard('{ArrowDown}{Enter}')

    expect(applyChoiceSelection).toHaveBeenCalledWith(nestedChoiceSetId, ['srd-cc-5.2.1:lute'])
  })

  it('shows budget and browse controls after selecting gold', async () => {
    const user = userEvent.setup()
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: equipmentStepBardClassFixture.id, level: 1 as const },
      choiceSelections: {
        [startingEquipmentChoiceSetId(equipmentStepBardClassFixture.id)]: ['starting-gold'],
      },
      equipment: {
        mode: 'gold' as const,
        purchases: [],
        editedSincePackageSelection: false,
      },
    }

    renderEquipmentStep(draft)

    expect(screen.getByText(EQUIPMENT_SELECTED_PACKAGE_EYEBROW)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Starting Gold' })).toBeInTheDocument()
    expect(screen.queryByRole('radio', { name: /^Starting Gold/ })).not.toBeInTheDocument()
    expect(screen.getByText(/\d[\d,]* GP remaining/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: EQUIPMENT_STEP_BROWSE_LABEL })).toBeInTheDocument()
    expect(screen.getAllByText(/90 GP/).length).toBeGreaterThanOrEqual(1)

    await user.click(screen.getByRole('button', { name: EQUIPMENT_STEP_BROWSE_LABEL }))

    expect(screen.getByRole('dialog', { name: 'Choose equipment' })).toBeInTheDocument()
  })

  it('reveals the option list when changing the selected package', async () => {
    const user = userEvent.setup()
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: equipmentStepBardClassFixture.id, level: 1 as const },
      choiceSelections: {
        [startingEquipmentChoiceSetId(equipmentStepBardClassFixture.id)]: ['starting-gold'],
      },
      equipment: {
        mode: 'gold' as const,
        purchases: [],
        editedSincePackageSelection: false,
      },
    }

    renderEquipmentStep(draft)

    expect(screen.queryByRole('radio', { name: /^Starting Gold/ })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: EQUIPMENT_CHANGE_PACKAGE_LABEL }))

    expect(screen.getByRole('radio', { name: /^Starting Gold/ })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: /^Standard Equipment/ })).toBeInTheDocument()
  })

  it('collapses the chooser when clicking the already-selected package', async () => {
    const user = userEvent.setup()
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: equipmentStepBardClassFixture.id, level: 1 as const },
      choiceSelections: {
        [startingEquipmentChoiceSetId(equipmentStepBardClassFixture.id)]: ['starting-gold'],
      },
      equipment: {
        mode: 'gold' as const,
        purchases: [],
        editedSincePackageSelection: false,
      },
    }

    const { applyEquipmentAction } = renderEquipmentStep(draft)

    expect(screen.queryByRole('radio', { name: /^Starting Gold/ })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: EQUIPMENT_CHANGE_PACKAGE_LABEL }))
    await user.click(screen.getByRole('radio', { name: /^Starting Gold/ }))

    expect(screen.queryByRole('radio', { name: /^Starting Gold/ })).not.toBeInTheDocument()
    expect(screen.getByText(EQUIPMENT_SELECTED_PACKAGE_EYEBROW)).toBeInTheDocument()
    expect(applyEquipmentAction).not.toHaveBeenCalled()
  })

  it('shows Proficiency available for instruments on the gold path before proficiency picks', async () => {
    const user = userEvent.setup()
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: equipmentStepBardClassFixture.id, level: 1 as const },
      choiceSelections: {
        [startingEquipmentChoiceSetId(equipmentStepBardClassFixture.id)]: ['starting-gold'],
      },
      equipment: {
        mode: 'gold' as const,
        purchases: [],
        editedSincePackageSelection: false,
      },
    }

    renderEquipmentStep(draft)

    await user.click(screen.getByRole('button', { name: EQUIPMENT_STEP_BROWSE_LABEL }))

    const luteRow = screen
      .getAllByRole('listitem')
      .find((row) => within(row).queryByText(equipmentStepLuteFixture.name))!

    expect(
      within(luteRow).getByText(OPTION_PRESENTATION_PROFICIENCY_AVAILABLE_LABEL),
    ).toBeInTheDocument()
    expect(within(luteRow).queryByText('Not proficient')).not.toBeInTheDocument()
  })

  it('shows over-budget catalog armor on the gold path with purchase disabled', async () => {
    const user = userEvent.setup()
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: equipmentStepBardClassFixture.id, level: 1 as const },
      choiceSelections: {
        [startingEquipmentChoiceSetId(equipmentStepBardClassFixture.id)]: ['starting-gold'],
      },
      equipment: {
        mode: 'gold' as const,
        purchases: [],
        editedSincePackageSelection: false,
      },
    }

    renderEquipmentStep(draft)

    await user.click(screen.getByRole('button', { name: EQUIPMENT_STEP_BROWSE_LABEL }))
    await user.type(screen.getByRole('searchbox', { name: 'Search catalog' }), 'breastplate')

    const breastplateRow = screen
      .getAllByRole('listitem')
      .find((row) => within(row).queryByText(equipmentStepBreastplateFixture.name))!

    expect(within(breastplateRow).queryByText(/400 GP needed/)).not.toBeInTheDocument()
    expect(within(breastplateRow).getByRole('button', { name: 'Add' })).toBeDisabled()

    const unaffordableBadge =
      within(breastplateRow).queryByText(EQUIPMENT_PICKER_CANNOT_AFFORD_LABEL) ??
      within(breastplateRow).getByText(EQUIPMENT_PICKER_EXCEEDS_STARTING_BUDGET_LABEL)
    await user.hover(unaffordableBadge)
    expect(await screen.findByRole('tooltip')).toHaveTextContent('400 GP needed')
    expect(screen.getByRole('tooltip')).toHaveTextContent('90 GP remaining')
  })

  it('adds a gold purchase from the picker drawer', async () => {
    const user = userEvent.setup()
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: equipmentStepBardClassFixture.id, level: 1 as const },
      choiceSelections: {
        [startingEquipmentChoiceSetId(equipmentStepBardClassFixture.id)]: ['starting-gold'],
      },
      equipment: {
        mode: 'gold' as const,
        purchases: [],
        editedSincePackageSelection: false,
      },
    }
    const { applyEquipmentAction } = renderEquipmentStep(draft)

    await user.click(screen.getByRole('button', { name: EQUIPMENT_STEP_BROWSE_LABEL }))
    const leatherArmorRow = screen
      .getAllByRole('listitem')
      .find((row) => within(row).queryByText(equipmentStepLeatherArmorFixture.name))!
    await user.click(within(leatherArmorRow).getByRole('button', { name: 'Add' }))

    expect(applyEquipmentAction).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: 'apply_purchase_intent',
        equipmentId: equipmentStepLeatherArmorFixture.id,
        requestedQuantity: 1,
      }),
      equipmentActionOptionsMatcher(),
      expect.any(Object),
    )
    expectLastEquipmentActionApplied(applyEquipmentAction, {
      equipment: expect.objectContaining({
        purchases: [
          expect.objectContaining({
            equipmentId: equipmentStepLeatherArmorFixture.id,
            quantity: 1,
            sourceMode: 'startingGold',
            origin: 'picker',
            id: expect.any(String),
          }),
        ],
      }),
    })
  })

  it('renders an item added from the picker in Added Equipment', async () => {
    const user = userEvent.setup()
    const initialDraft: CharacterBuilderDraft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: equipmentStepBardClassFixture.id, level: 1 },
      choiceSelections: {
        [startingEquipmentChoiceSetId(equipmentStepBardClassFixture.id)]: ['starting-gold'],
      },
      equipment: { mode: 'gold', purchases: [], editedSincePackageSelection: false },
    }

    function StatefulStep() {
      const [draft, setDraft] = useState(initialDraft)
      const mutations = createEquipmentStepSessionMutations(draft, context)
      const applyEquipmentAction: EquipmentStepSessionMutations['applyEquipmentAction'] = (
        action,
        options,
        draftAtAction,
      ) => {
        const result = mutations.applyEquipmentAction(action, options, draftAtAction)
        if (result.status === 'applied') {
          setDraft((current) => mergeCharacterBuilderDraft(current, result.patch))
        }
        return result
      }
      return (
        <EquipmentStep
          context={context}
          draft={draft}
          resolution={resolveCharacterBuild(draft, context)}
          validationIssues={[]}
          applyChoiceSelection={mutations.applyChoiceSelection}
          applyEquipmentAction={applyEquipmentAction}
          onNavigateToStep={vi.fn()}
        />
      )
    }
    render(<StatefulStep />)

    await user.click(screen.getByRole('button', { name: EQUIPMENT_STEP_BROWSE_LABEL }))
    const leatherArmorRow = screen
      .getAllByRole('listitem')
      .find((row) => within(row).queryByText(equipmentStepLeatherArmorFixture.name))!
    await user.click(within(leatherArmorRow).getByRole('button', { name: 'Add' }))
    await user.keyboard('{Escape}')

    expect(screen.getByText('Added Equipment')).toBeInTheDocument()
    expect(screen.getByText(equipmentStepLeatherArmorFixture.name)).toBeInTheDocument()
  })

  it('raises the purchased aggregate from the picker card header stepper', async () => {
    const user = userEvent.setup()
    const rationsId = equipmentStepRationsFixture.id
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: equipmentStepBardClassFixture.id, level: 1 as const },
      choiceSelections: {
        [startingEquipmentChoiceSetId(equipmentStepBardClassFixture.id)]: ['starting-gold'],
      },
      equipment: {
        mode: 'gold' as const,
        purchases: [],
        editedSincePackageSelection: false,
      },
    }
    const { applyEquipmentAction } = renderEquipmentStep(draft)

    await user.click(screen.getByRole('button', { name: EQUIPMENT_STEP_BROWSE_LABEL }))
    await user.type(screen.getByRole('searchbox', { name: 'Search catalog' }), 'rations')

    const rationsRow = screen
      .getAllByRole('listitem')
      .find((row) => within(row).queryByText(equipmentStepRationsFixture.name))!

    await user.click(within(rationsRow).getByRole('button', { name: 'Add' }))

    expect(applyEquipmentAction).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: 'apply_purchase_intent',
        equipmentId: rationsId,
        requestedQuantity: 1,
      }),
      equipmentActionOptionsMatcher(),
      expect.any(Object),
    )
    expectLastEquipmentActionApplied(applyEquipmentAction, {
      equipment: expect.objectContaining({
        purchases: [
          expect.objectContaining({
            equipmentId: rationsId,
            quantity: 1,
            sourceMode: 'startingGold',
            origin: 'picker',
            id: expect.any(String),
          }),
        ],
      }),
    })
  })

  it('updates stackable purchase quantity from the inventory stepper', async () => {
    const user = userEvent.setup()
    const rationsId = equipmentStepRationsFixture.id
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: equipmentStepBardClassFixture.id, level: 1 as const },
      choiceSelections: {
        [startingEquipmentChoiceSetId(equipmentStepBardClassFixture.id)]: ['starting-gold'],
      },
      equipment: {
        mode: 'gold' as const,
        purchases: [
          {
            equipmentId: rationsId,
            quantity: 2,
            sourceMode: 'startingGold' as const,
            origin: 'picker' as const,
          },
        ],
        editedSincePackageSelection: false,
      },
    }
    const { applyEquipmentAction } = renderEquipmentStep(draft)

    await user.click(screen.getByRole('button', { name: 'Increase Rations quantity' }))

    expect(applyEquipmentAction).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: 'set_purchase_quantity',
        quantity: 3,
      }),
      equipmentActionOptionsMatcher(),
      draft,
    )
    expectLastEquipmentActionApplied(applyEquipmentAction, {
      equipment: expect.objectContaining({
        purchases: [
          expect.objectContaining({
            equipmentId: rationsId,
            quantity: 3,
            sourceMode: 'startingGold',
            origin: 'picker',
          }),
        ],
      }),
    })
  })

  it('shows package customize and browse shopping on the package path', async () => {
    const user = userEvent.setup()
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: equipmentStepBardClassFixture.id, level: 1 as const },
      choiceSelections: {
        [startingEquipmentChoiceSetId(equipmentStepBardClassFixture.id)]: ['standard-equipment'],
        [nestedStartingEquipmentChoiceSetId(
          equipmentStepBardClassFixture.id,
          'standard-equipment',
          1,
        )]: ['srd-cc-5.2.1:lute'],
      },
      equipment: {
        mode: 'package' as const,
        purchases: [],
        editedSincePackageSelection: false,
      },
    }

    renderEquipmentStep(draft)

    expect(screen.getByRole('button', { name: /^Starting Package/ })).toBeInTheDocument()
    expect(screen.getByText(/\d[\d,]* GP remaining/)).toBeInTheDocument()
    expect(screen.getAllByText(/19 GP/).length).toBeGreaterThanOrEqual(1)
    expect(screen.getByRole('button', { name: EQUIPMENT_STEP_BROWSE_LABEL })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: EQUIPMENT_STEP_BROWSE_LABEL }))
    expect(screen.getByRole('dialog', { name: 'Choose equipment' })).toBeInTheDocument()

    await user.keyboard('{Escape}')
    await user.click(screen.getByRole('button', { name: /^Starting Package/ }))
    await user.click(screen.getByRole('button', { name: EQUIPMENT_PACKAGE_CUSTOMIZE_LABEL }))

    expect(
      screen.getByText('Choose which package items to keep as starting-gold purchases.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Use starting gold' })).toBeInTheDocument()
  })

  it('shows the gold-option empty state in inventory while guidance handles shopping', () => {
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: equipmentStepBardClassFixture.id, level: 1 as const },
      choiceSelections: {
        [startingEquipmentChoiceSetId(equipmentStepBardClassFixture.id)]: ['starting-gold'],
      },
      equipment: {
        mode: 'gold' as const,
        purchases: [],
        editedSincePackageSelection: false,
      },
    }

    renderEquipmentStep(draft)

    expect(
      screen.getByText(new RegExp(EQUIPMENT_GOLD_OPTION_STARTING_MESSAGE_SHORT)),
    ).toBeInTheDocument()
    expect(screen.getByText(/\d[\d,]* GP remaining/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: EQUIPMENT_STEP_BROWSE_LABEL })).toBeInTheDocument()
  })

  describe('package switch resolution', () => {
    function goldDraftWithRations(quantity: number) {
      const rationsId = equipmentStepRationsFixture.id

      return {
        ...createEmptyCharacterBuilderDraft(),
        class: { classId: equipmentStepBardClassFixture.id, level: 1 as const },
        choiceSelections: {
          [startingEquipmentChoiceSetId(equipmentStepBardClassFixture.id)]: ['starting-gold'],
        },
        equipment: {
          mode: 'gold' as const,
          purchases: [
            {
              id: 'purchase-rations',
              equipmentId: rationsId,
              quantity,
              sourceMode: 'startingGold' as const,
              origin: 'picker' as const,
            },
          ],
          editedSincePackageSelection: false,
        },
      }
    }

    async function openPackageSwitchToStandard(user: ReturnType<typeof userEvent.setup>) {
      await user.click(screen.getByRole('button', { name: EQUIPMENT_CHANGE_PACKAGE_LABEL }))
      await user.click(screen.getByRole('radio', { name: /^Standard Equipment/ }))
    }

    it('opens the resolution modal when gold purchases exceed the target allowance', async () => {
      const user = userEvent.setup()
      const { applyEquipmentAction } = renderEquipmentStep(goldDraftWithRations(40))

      await openPackageSwitchToStandard(user)

      expect(
        screen.getByRole('heading', { name: 'Adjust purchases before switching' }),
      ).toBeInTheDocument()
      expectNoAppliedEquipmentMutations(applyEquipmentAction)
    })

    it('does not commit draft changes from the modal until confirmed', async () => {
      const user = userEvent.setup()
      const { applyEquipmentAction } = renderEquipmentStep(goldDraftWithRations(40))

      await openPackageSwitchToStandard(user)
      await user.click(screen.getByRole('button', { name: 'Decrease Rations quantity' }))
      await user.click(screen.getByRole('button', { name: 'Cancel' }))

      expectNoAppliedEquipmentMutations(applyEquipmentAction)
      expect(
        screen.queryByRole('heading', { name: 'Adjust purchases before switching' }),
      ).not.toBeInTheDocument()
    })

    it('shows the blocked modal when non-editable purchases exceed the allowance', async () => {
      const user = userEvent.setup()
      const draft = {
        ...createEmptyCharacterBuilderDraft(),
        class: { classId: equipmentStepBardClassFixture.id, level: 1 as const },
        choiceSelections: {
          [startingEquipmentChoiceSetId(equipmentStepBardClassFixture.id)]: ['starting-gold'],
        },
        equipment: {
          mode: 'gold' as const,
          purchases: [
            {
              id: 'purchase-breastplate',
              equipmentId: equipmentStepBreastplateFixture.id,
              quantity: 1,
              sourceMode: 'manual' as const,
            },
          ],
          editedSincePackageSelection: false,
        },
      }
      const { applyEquipmentAction } = renderEquipmentStep(draft)

      await openPackageSwitchToStandard(user)

      expect(screen.getByRole('heading', { name: 'Cannot switch packages' })).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Switch package' })).not.toBeInTheDocument()
      expect(
        screen.queryByRole('button', { name: 'Decrease Breastplate quantity' }),
      ).not.toBeInTheDocument()
      expectNoAppliedEquipmentMutations(applyEquipmentAction)
    })

    it('commits the package switch when draft purchases fit the target allowance', async () => {
      const user = userEvent.setup()
      const rationsId = equipmentStepRationsFixture.id
      const draft = goldDraftWithRations(40)
      const { applyEquipmentAction } = renderEquipmentStep(draft)
      const choiceSetId = startingEquipmentChoiceSetId(equipmentStepBardClassFixture.id)

      await openPackageSwitchToStandard(user)
      await user.click(screen.getByRole('button', { name: 'Decrease Rations quantity' }))
      await user.click(screen.getByRole('button', { name: 'Decrease Rations quantity' }))
      await user.click(screen.getByRole('button', { name: 'Switch package' }))

      expect(applyEquipmentAction).toHaveBeenLastCalledWith(
        expect.objectContaining({
          kind: 'resolve_package_switch',
          targetOptionId: 'standard-equipment',
          choiceSetId,
        }),
        equipmentActionOptionsMatcher(),
        draft,
      )
      expectLastEquipmentActionApplied(applyEquipmentAction, {
        choiceSelections: expect.objectContaining({
          [choiceSetId]: ['standard-equipment'],
        }),
        equipment: expect.objectContaining({
          mode: 'package',
          purchases: [
            expect.objectContaining({
              equipmentId: rationsId,
              quantity: 38,
              sourceMode: 'startingGold',
              origin: 'picker',
            }),
          ],
        }),
      })
    })
  })

  describe('retained purchases after a class change', () => {
    const rationsId = equipmentStepRationsFixture.id
    const choiceSetId = startingEquipmentChoiceSetId(equipmentStepBardClassFixture.id)

    function unresolvedDraftWithRations(quantity: number): CharacterBuilderDraft {
      return {
        ...createEmptyCharacterBuilderDraft(),
        class: { classId: equipmentStepBardClassFixture.id, level: 1 },
        equipment: {
          mode: 'package',
          purchases: [
            {
              id: 'purchase-rations',
              equipmentId: rationsId,
              quantity,
              sourceMode: 'startingGold',
              origin: 'picker',
            },
          ],
          classPackage: { state: 'unresolved' },
          editedSincePackageSelection: false,
        },
      }
    }

    function renderStateful(initialDraft: CharacterBuilderDraft) {
      const applyChoiceSelection = vi.fn<BuilderStepSessionMutations['applyChoiceSelection']>()
      const applyEquipmentAction = vi.fn<BuilderStepSessionMutations['applyEquipmentAction']>()

      function StatefulEquipmentStep() {
        const [draft, setDraft] = useState(initialDraft)
        const mutations = createEquipmentStepSessionMutations(draft, context)
        applyEquipmentAction.mockImplementation((action, options, draftAtAction) => {
          const result = mutations.applyEquipmentAction(action, options, draftAtAction)
          if (result.status === 'applied') {
            setDraft((current) => mergeCharacterBuilderDraft(current, result.patch))
          }
          return result
        })
        applyChoiceSelection.mockImplementation((choiceSetId, selection) => {
          mutations.applyChoiceSelection(choiceSetId, selection)
        })

        return (
          <EquipmentStep
            context={context}
            draft={draft}
            resolution={resolveCharacterBuild(draft, context)}
            validationIssues={[]}
            applyChoiceSelection={applyChoiceSelection}
            applyEquipmentAction={applyEquipmentAction}
            onNavigateToStep={vi.fn()}
          />
        )
      }

      render(<StatefulEquipmentStep />)
      return { applyChoiceSelection, applyEquipmentAction }
    }

    it('renders the retained cart with unresolved funding and no Browse', () => {
      renderEquipmentStep(unresolvedDraftWithRations(2))

      expect(screen.getByText('Added Equipment')).toBeInTheDocument()
      expect(screen.getByText('Rations')).toBeInTheDocument()
      expect(screen.getByRole('heading', { name: 'Starting funds not set' })).toBeInTheDocument()
      expect(screen.queryByRole('heading', { name: /remaining/ })).not.toBeInTheDocument()
      expect(
        screen.queryByRole('button', { name: EQUIPMENT_STEP_BROWSE_LABEL }),
      ).not.toBeInTheDocument()
    })

    it('keeps the cart and shows the new budget when choosing Starting Gold', async () => {
      const user = userEvent.setup()
      const { applyEquipmentAction } = renderStateful(unresolvedDraftWithRations(2))

      await user.click(screen.getByRole('radio', { name: /^Starting Gold/ }))

      expect(applyEquipmentAction).toHaveBeenCalledWith(
        expect.objectContaining({
          kind: 'select_package',
          optionId: 'starting-gold',
          choiceSetId,
        }),
        equipmentActionOptionsMatcher(),
        expect.any(Object),
      )
      expectLastEquipmentActionApplied(applyEquipmentAction, {
        choiceSelections: expect.objectContaining({ [choiceSetId]: ['starting-gold'] }),
        equipment: expect.objectContaining({
          purchases: [expect.objectContaining({ equipmentId: rationsId, quantity: 2 })],
        }),
      })
      expect(screen.getByText(/GP remaining/)).toBeInTheDocument()
      expect(
        screen.queryByRole('heading', { name: 'Starting funds not set' }),
      ).not.toBeInTheDocument()
    })

    it('resolves the cart through the selection modal when choosing a standard package', async () => {
      const user = userEvent.setup()
      const { applyEquipmentAction } = renderStateful(unresolvedDraftWithRations(40))

      await user.click(screen.getByRole('radio', { name: /^Standard Equipment/ }))

      expect(
        screen.getByRole('heading', { name: 'Adjust purchases for this option' }),
      ).toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: 'Cancel' }))
      expectNoAppliedEquipmentMutations(applyEquipmentAction)
      expect(screen.getByRole('heading', { name: 'Starting funds not set' })).toBeInTheDocument()

      await user.click(screen.getByRole('radio', { name: /^Standard Equipment/ }))
      await user.click(screen.getByRole('button', { name: 'Decrease Rations quantity' }))
      await user.click(screen.getByRole('button', { name: 'Decrease Rations quantity' }))
      await user.click(screen.getByRole('button', { name: 'Choose option' }))

      expect(applyEquipmentAction).toHaveBeenLastCalledWith(
        expect.objectContaining({
          kind: 'resolve_package_switch',
          targetOptionId: 'standard-equipment',
          choiceSetId,
        }),
        equipmentActionOptionsMatcher(),
        expect.any(Object),
      )
      expectLastEquipmentActionApplied(applyEquipmentAction, {
        choiceSelections: expect.objectContaining({ [choiceSetId]: ['standard-equipment'] }),
        equipment: expect.objectContaining({
          purchases: [expect.objectContaining({ equipmentId: rationsId, quantity: 38 })],
        }),
      })
    })
  })

  itAxe('has no axe accessibility violations', async () => {
    const { container } = renderEquipmentStep()

    await expectNoAxeViolations(container)
  })
})

describe('EquipmentStep monk proficiency-linked grants', () => {
  it('shows the included tool field when standard equipment is selected', () => {
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: equipmentStepMonkClassFixture.id, level: 1 as const },
      choiceSelections: {
        [startingEquipmentChoiceSetId(equipmentStepMonkClassFixture.id)]: ['standard-equipment'],
      },
      equipment: {
        mode: 'package' as const,
        purchases: [],
        editedSincePackageSelection: false,
      },
    }

    renderMonkEquipmentStep(draft)

    expect(screen.getByText(EQUIPMENT_INCLUDED_TOOL_SECTION_LABEL)).toBeInTheDocument()
    expect(screen.getByText(EQUIPMENT_INCLUDED_TOOL_RELATIONSHIP_GUIDANCE)).toBeInTheDocument()
    expect(screen.getByText("Artisan's Tools or Musical Instrument")).toBeInTheDocument()
  })

  it('selects standard monk equipment without clearing proficiency answers', async () => {
    const user = userEvent.setup()
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: equipmentStepMonkClassFixture.id, level: 1 as const },
    }
    const choiceSetId = startingEquipmentChoiceSetId(equipmentStepMonkClassFixture.id)
    const { applyEquipmentAction } = renderMonkEquipmentStep(draft)

    await user.click(screen.getByRole('radio', { name: /^Standard Equipment/ }))

    expect(applyEquipmentAction).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: 'select_package',
        optionId: 'standard-equipment',
        choiceSetId,
      }),
      equipmentActionOptionsMatcher(),
      draft,
    )
    expectLastEquipmentActionApplied(applyEquipmentAction, {
      choiceSelections: expect.objectContaining({
        [choiceSetId]: ['standard-equipment'],
      }),
      equipment: expect.objectContaining({ mode: 'package' }),
    })
  })

  it('writes the shared class-tools answer when selecting a tool inline', async () => {
    const user = userEvent.setup()
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: equipmentStepMonkClassFixture.id, level: 1 as const },
      choiceSelections: {
        [startingEquipmentChoiceSetId(equipmentStepMonkClassFixture.id)]: ['standard-equipment'],
      },
      equipment: {
        mode: 'package' as const,
        purchases: [],
        editedSincePackageSelection: false,
      },
    }
    const { applyChoiceSelection } = renderMonkEquipmentStep(draft)

    await user.click(screen.getByRole('radio', { name: /^Lute$/ }))

    expect(applyChoiceSelection).toHaveBeenCalledWith(monkToolChoiceSetId, [
      equipmentStepLuteFixture.id,
    ])
  })

  it('syncs inline tool changes to inventory and replaces the previous tool', async () => {
    const user = userEvent.setup()
    let draft: CharacterBuilderDraft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: equipmentStepMonkClassFixture.id, level: 1 as const },
      choiceSelections: {
        [startingEquipmentChoiceSetId(equipmentStepMonkClassFixture.id)]: ['standard-equipment'],
        [monkToolChoiceSetId]: [equipmentStepLuteFixture.id],
      },
      equipment: {
        mode: 'package' as const,
        purchases: [],
        editedSincePackageSelection: false,
      },
    }

    const monkContext = createStandaloneBuilderContextFixture({
      catalog: equipmentStepCatalogFixture,
    })

    const noopMutations = noopEquipmentSessionMutations()
    const { rerender } = render(
      <EquipmentStep
        context={monkContext}
        draft={draft}
        resolution={resolveCharacterBuild(draft, monkContext)}
        validationIssues={[]}
        {...noopMutations}
        onNavigateToStep={vi.fn()}
      />,
    )

    expect(
      within(screen.getByLabelText('Starting equipment options')).getByRole('heading', {
        name: 'Standard Equipment',
      }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: EQUIPMENT_CHANGE_PACKAGE_LABEL }))
    expect(screen.getByRole('radio', { name: /^Lute$/ })).toBeChecked()

    draft = {
      ...draft,
      choiceSelections: {
        ...draft.choiceSelections,
        [monkToolChoiceSetId]: [equipmentStepDrumFixture.id],
      },
    }

    rerender(
      <EquipmentStep
        context={monkContext}
        draft={draft}
        resolution={resolveCharacterBuild(draft, monkContext)}
        validationIssues={[]}
        {...noopMutations}
        onNavigateToStep={vi.fn()}
      />,
    )

    expect(screen.getByRole('radio', { name: /^Drum$/ })).toBeChecked()
    expect(screen.getByRole('radio', { name: /^Lute$/ })).not.toBeChecked()
  })

  it('displays a proficiencies preselection in the inline field', async () => {
    const user = userEvent.setup()
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: equipmentStepMonkClassFixture.id, level: 1 as const },
      choiceSelections: {
        [startingEquipmentChoiceSetId(equipmentStepMonkClassFixture.id)]: ['standard-equipment'],
        [monkToolChoiceSetId]: [equipmentStepDrumFixture.id],
      },
      equipment: {
        mode: 'package' as const,
        purchases: [],
        editedSincePackageSelection: false,
      },
    }

    renderMonkEquipmentStep(draft)

    expect(
      within(screen.getByLabelText('Starting equipment options')).getByRole('heading', {
        name: 'Standard Equipment',
      }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: EQUIPMENT_CHANGE_PACKAGE_LABEL }))

    expect(screen.getByRole('radio', { name: /^Drum$/ })).toBeChecked()
  })

  it('preserves the class-tools answer when switching between standard and gold', async () => {
    const user = userEvent.setup()
    const monkContext = createStandaloneBuilderContextFixture({
      catalog: equipmentStepCatalogFixture,
    })

    let draft: CharacterBuilderDraft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: equipmentStepMonkClassFixture.id, level: 1 as const },
      choiceSelections: {
        [startingEquipmentChoiceSetId(equipmentStepMonkClassFixture.id)]: ['standard-equipment'],
        [monkToolChoiceSetId]: [equipmentStepLuteFixture.id],
      },
      equipment: {
        mode: 'package' as const,
        purchases: [],
        editedSincePackageSelection: false,
      },
    }

    const trackedApplyEquipmentAction = vi.fn<BuilderStepSessionMutations['applyEquipmentAction']>()

    const bindEquipmentMutations = (currentDraft: CharacterBuilderDraft) => {
      const mutations = createEquipmentStepSessionMutations(currentDraft, monkContext)
      trackedApplyEquipmentAction.mockImplementation((action, options, draftAtAction) =>
        mutations.applyEquipmentAction(action, options, draftAtAction),
      )
      return trackedApplyEquipmentAction
    }

    let sessionMutations = createEquipmentStepSessionMutations(draft, monkContext)
    let applyEquipmentAction = bindEquipmentMutations(draft)

    const { rerender } = render(
      <EquipmentStep
        context={monkContext}
        draft={draft}
        resolution={resolveCharacterBuild(draft, monkContext)}
        validationIssues={[]}
        applyChoiceSelection={sessionMutations.applyChoiceSelection}
        applyEquipmentAction={applyEquipmentAction}
        onNavigateToStep={vi.fn()}
      />,
    )

    await user.click(screen.getByRole('button', { name: EQUIPMENT_CHANGE_PACKAGE_LABEL }))
    await user.click(screen.getByRole('radio', { name: /^Starting Gold/ }))

    expectLastEquipmentActionApplied(trackedApplyEquipmentAction, {
      choiceSelections: expect.objectContaining({
        [monkToolChoiceSetId]: [equipmentStepLuteFixture.id],
      }),
    })

    draft = {
      ...draft,
      choiceSelections: {
        [startingEquipmentChoiceSetId(equipmentStepMonkClassFixture.id)]: ['starting-gold'],
        [monkToolChoiceSetId]: [equipmentStepLuteFixture.id],
      },
      equipment: {
        mode: 'gold' as const,
        purchases: [],
        editedSincePackageSelection: false,
      },
    }

    sessionMutations = createEquipmentStepSessionMutations(draft, monkContext)
    applyEquipmentAction = bindEquipmentMutations(draft)
    rerender(
      <EquipmentStep
        context={monkContext}
        draft={draft}
        resolution={resolveCharacterBuild(draft, monkContext)}
        validationIssues={[]}
        applyChoiceSelection={sessionMutations.applyChoiceSelection}
        applyEquipmentAction={applyEquipmentAction}
        onNavigateToStep={vi.fn()}
      />,
    )

    expect(screen.queryByText(EQUIPMENT_INCLUDED_TOOL_SECTION_LABEL)).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: EQUIPMENT_CHANGE_PACKAGE_LABEL }))
    await user.click(screen.getByRole('radio', { name: /^Standard Equipment/ }))

    expectLastEquipmentActionApplied(trackedApplyEquipmentAction, {
      choiceSelections: expect.objectContaining({
        [monkToolChoiceSetId]: [equipmentStepLuteFixture.id],
      }),
    })
  })
})
