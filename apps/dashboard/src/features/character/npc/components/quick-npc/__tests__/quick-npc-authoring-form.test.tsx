import * as React from 'react'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  createCampaignNpcBuilderContextFixture,
  populatedBuilderCatalog,
} from '../../../../lib/fixtures/character-builder-fixtures'
import {
  quickNpcMemberSetupWithChosenTitle,
  quickNpcOrganizationMemberCreateContext,
  quickNpcTestOrganization,
} from '../../../lib/quick-npc/quick-npc-test-fixtures'
import { renderWithProviders } from '@/test/render'

import { FormShellFooterScope, FormShellFooterSlot } from '@rpg/ui/form'

import { QuickNpcAuthoringForm } from '../quick-npc-authoring-form'
import { QuickNpcEditingLockProvider } from '../quick-npc-editing-lock'
import { useQuickNpcEditingLock } from '../use-quick-npc-editing-lock'

vi.mock('../../../lib/quick-npc/quick-npc-requirement-options.lib', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>()
  return {
    ...actual,
    buildQuickNpcRequirementOptionSets: () => ({
      weapons: [
        {
          option: { value: 'srd-cc-5.2.1:longsword', label: 'Longsword' },
          pickerItem: {
            equipment: { id: 'srd-cc-5.2.1:longsword', name: 'Longsword', kind: 'weapon' },
            state: {
              isProficient: true,
              recommendation: { tier: 'neutral', reasons: [], specificity: 'exact' },
            },
          },
          row: {
            name: 'Longsword',
            priceLabel: '15 gp',
            kindLabel: 'Weapon',
            comparisonGroups: [],
          },
        },
      ],
      spells: [],
    }),
  }
})

const createNpcMock = vi.hoisted(() => vi.fn())
const generateCharacterSpeciesNameMock = vi.hoisted(() => vi.fn())
const resolveQuickNpcAuthoringCreateInputMock = vi.hoisted(() => vi.fn())

vi.mock('../../../lib/quick-npc/quick-npc-narrative-on-create.lib', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>()
  return {
    ...actual,
    resolveQuickNpcAuthoringCreateInput: resolveQuickNpcAuthoringCreateInputMock,
  }
})

vi.mock('../../../../lib/naming/character-species-name-generation.lib', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>()
  return {
    ...actual,
    generateCharacterSpeciesName: generateCharacterSpeciesNameMock,
  }
})

vi.mock('../../../hooks/use-create-npc', () => ({
  useCreateNpc: () => ({
    mutateAsync: createNpcMock,
    isPending: false,
    isSuccess: false,
  }),
}))

beforeAll(() => {
  if (!HTMLElement.prototype.hasPointerCapture) {
    HTMLElement.prototype.hasPointerCapture = () => false
    HTMLElement.prototype.setPointerCapture = () => {}
    HTMLElement.prototype.releasePointerCapture = () => {}
  }
  if (!HTMLElement.prototype.scrollIntoView) {
    HTMLElement.prototype.scrollIntoView = () => {}
  }
})

const createContext = quickNpcOrganizationMemberCreateContext(quickNpcTestOrganization)

const quickFighter = {
  ...populatedBuilderCatalog.classes[0]!,
  characterCreation: {
    proficiencies: {
      skills: {
        choices: [{ id: 'class-skills', choose: 1, from: ['athletics'] }],
      },
    },
  },
}

const buildContext = createCampaignNpcBuilderContextFixture({
  catalog: {
    ...populatedBuilderCatalog,
    classes: [quickFighter],
  },
})

const setup = quickNpcMemberSetupWithChosenTitle({
  speciesId: 'srd-cc-5.2.1:dwarf',
  classId: quickFighter.id,
  level: 1,
})

function QuickNpcEditingLockRegistrar({
  requestFocus,
}: {
  requestFocus: ReturnType<typeof vi.fn>
}) {
  const { register } = useQuickNpcEditingLock()

  React.useEffect(() => {
    register({ requestFocus: requestFocus as () => void })
    return () => register(null)
  }, [register, requestFocus])

  return null
}

function renderAuthoringForm(
  overrides: Partial<React.ComponentProps<typeof QuickNpcAuthoringForm>> = {},
  options: { withEditingLock?: boolean; requestFocus?: ReturnType<typeof vi.fn> } = {},
) {
  const props = {
    campaignId: 'campaign-test-1',
    buildContext,
    createContext,
    setup,
    onCancel: vi.fn(),
    onChangeSetup: vi.fn(),
    onSetupSummaryEdit: vi.fn(),
    onCreated: vi.fn(),
    ...overrides,
  }

  const requestFocus = options.requestFocus ?? vi.fn()
  const shell = (
    <FormShellFooterScope>
      {options.withEditingLock ? (
        <QuickNpcEditingLockProvider>
          <QuickNpcEditingLockRegistrar requestFocus={requestFocus} />
          <QuickNpcAuthoringForm {...props} />
        </QuickNpcEditingLockProvider>
      ) : (
        <QuickNpcAuthoringForm {...props} />
      )}
      <div data-testid="quick-npc-external-footer">
        <FormShellFooterSlot />
      </div>
    </FormShellFooterScope>
  )

  return {
    props,
    requestFocus,
    ...renderWithProviders(shell),
  }
}

describe('QuickNpcAuthoringForm', () => {
  beforeEach(async () => {
    createNpcMock.mockReset()
    generateCharacterSpeciesNameMock.mockReset()
    generateCharacterSpeciesNameMock.mockResolvedValue({ ok: true, name: 'Thorin Stonehelm' })
    resolveQuickNpcAuthoringCreateInputMock.mockReset()
    resolveQuickNpcAuthoringCreateInputMock.mockImplementation(async ({ prepareArgs }) => {
      const { prepareQuickNpcAuthoringCreate } =
        await import('../../../lib/quick-npc/quick-npc-authoring-submit.lib')
      return prepareQuickNpcAuthoringCreate(prepareArgs).input
    })
  })

  it('populates the name field when Generate is clicked', async () => {
    const user = userEvent.setup()
    renderAuthoringForm()

    await user.click(screen.getByRole('button', { name: 'Generate' }))

    await waitFor(() => {
      expect(screen.getByRole('textbox', { name: /name/i })).toHaveValue('Thorin Stonehelm')
    })
    expect(generateCharacterSpeciesNameMock).toHaveBeenCalledWith({
      speciesId: setup.speciesId,
      context: buildContext,
      gender: undefined,
    })
  })

  it('passes selected gender when Generate is clicked', async () => {
    const user = userEvent.setup()
    renderAuthoringForm()

    await user.click(screen.getByRole('radio', { name: 'Male' }))
    await user.click(screen.getByRole('button', { name: 'Generate' }))

    await waitFor(() => {
      expect(generateCharacterSpeciesNameMock).toHaveBeenCalledWith({
        speciesId: setup.speciesId,
        context: buildContext,
        gender: 'male',
      })
    })
  })

  it('shows a Details tab badge when Requirements is active and name is invalid', async () => {
    const user = userEvent.setup()
    renderAuthoringForm()

    await user.click(screen.getByRole('button', { name: /starting choices/i }))
    await user.click(screen.getByRole('button', { name: 'Create NPC' }))

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: /Details.*2 fields need attention/i }),
      ).toBeInTheDocument()
    })
  })

  it('shows structured setup summary rows with row-level Change actions', () => {
    renderAuthoringForm()

    expect(screen.getByText('Setup')).toBeInTheDocument()
    expect(screen.getByText('Guildmaster')).toBeInTheDocument()
    expect(screen.getByText('Dwarf')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Level 1 Fighter, Change build' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Change role' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Change species' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Change build' })).toBeInTheDocument()
  })

  it('publishes footer actions through externalFooter instead of inline form actions', () => {
    renderAuthoringForm()

    expect(screen.queryByRole('toolbar', { name: 'Form actions' })).not.toBeInTheDocument()
    expect(screen.getByTestId('quick-npc-external-footer')).toContainElement(
      screen.getByRole('button', { name: 'Create NPC' }),
    )
  })

  it('blocks user tab changes and submit while the editing lock is held', async () => {
    const user = userEvent.setup()
    const { requestFocus } = renderAuthoringForm({}, { withEditingLock: true })

    await user.click(screen.getByRole('button', { name: /starting choices/i }))
    expect(screen.getByRole('button', { name: /details/i })).toHaveAttribute('aria-pressed', 'true')
    expect(requestFocus).toHaveBeenCalled()

    requestFocus.mockClear()
    await user.click(screen.getByRole('radio', { name: 'Male' }))
    await user.type(screen.getByRole('textbox', { name: /name/i }), 'Locked Guard')
    await user.click(screen.getByRole('button', { name: 'Create NPC' }))

    await waitFor(() => expect(requestFocus).toHaveBeenCalled())
    expect(createNpcMock).not.toHaveBeenCalled()
  })

  it('returns to setup when setup values are no longer valid at submit time', async () => {
    const user = userEvent.setup()
    const onChangeSetup = vi.fn()
    renderAuthoringForm({
      onChangeSetup,
      setup: quickNpcMemberSetupWithChosenTitle({
        speciesId: 'srd-cc-5.2.1:not-a-species',
        classId: quickFighter.id,
        level: 1,
      }),
    })

    await user.click(screen.getByRole('radio', { name: 'Male' }))
    await user.type(screen.getByRole('textbox', { name: /name/i }), 'Guard Captain')
    await user.click(screen.getByRole('button', { name: 'Create NPC' }))

    await waitFor(() => expect(onChangeSetup).toHaveBeenCalledTimes(1))
    expect(createNpcMock).not.toHaveBeenCalled()
  })
})
