import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@rpg/contracts/shared'
import { CREATURE_SIZE_SET_ID, SENSE_SET_ID } from '@rpg/contracts'

import { renderWithProviders } from '@/test/render'

import type * as VocabularyFeature from '@/features/vocabulary'
import type * as SkillFeature from '@/features/content/skill-proficiencies/hooks/use-skill-proficiencies'

import type { CampaignRulesetLookup } from '@/lib/campaign-ruleset.lib'

const resolvedRulesetLookup: CampaignRulesetLookup = {
  status: 'resolved',
  rulesetId: 'srd-cc-5.2.1',
}

let mockRulesetLookup: CampaignRulesetLookup = resolvedRulesetLookup

vi.mock('@/lib/use-campaign-ruleset-lookup', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/use-campaign-ruleset-lookup')>()
  return {
    ...actual,
    useCampaignRulesetLookup: vi.fn((campaignId: string | undefined) => {
      const lookup = mockRulesetLookup
      return {
        lookup,
        rulesetId: actual.resolvedCampaignRulesetId(lookup),
        isPending: actual.campaignRulesetLookupPending(campaignId, lookup),
        isError: actual.campaignRulesetLookupFailed(campaignId, lookup),
      }
    }),
  }
})

vi.mock('@/features/campaign', async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>
  return {
    ...actual,
    useCampaigns: vi.fn(() => ({
      data: [{ id: 'camp_1', rulesetId: 'srd-cc-5.2.1' }],
      isPending: false,
      isError: false,
      refetch: vi.fn(),
    })),
  }
})

vi.mock('@/features/vocabulary', async (importOriginal) => {
  const vocabulary = await importOriginal<typeof VocabularyFeature>()
  return {
    ...vocabulary,
    useVocabularyEntryUsage: vi.fn(() => ({ data: undefined })),
    useLanguageVocabulary: vi.fn(),
    useSenseVocabulary: vi.fn(),
    useSizeVocabulary: vi.fn(),
  }
})

vi.mock('@/features/content/skill-proficiencies/hooks/use-skill-proficiencies', async () => {
  const actual = await vi.importActual<typeof SkillFeature>(
    '@/features/content/skill-proficiencies/hooks/use-skill-proficiencies',
  )
  return {
    ...actual,
    useSkillProficiencies: vi.fn(),
  }
})

import {
  buildSeedLanguageVocabulary,
  buildSeedVocabulary,
  useLanguageVocabulary,
  useSenseVocabulary,
  useSizeVocabulary,
} from '@/features/vocabulary'
import { buildLabelActiveVocabulary } from '@/features/vocabulary/lib/build-vocabulary-maps'
import { useSkillProficiencies } from '@/features/content/skill-proficiencies/hooks/use-skill-proficiencies'

import { VocabularyEntrySheet } from './vocabulary-entry-sheet'

const dragonEntry = {
  id: 'dragon',
  label: 'Dragon',
  description: 'Wyrms',
  source: 'system' as const,
  status: 'active' as const,
  usedBy: 0,
  languageAffinities: ['draconic'],
  monsterRecommendations: {
    senseIds: ['darkvision', 'blindsight'],
    skillRefs: ['perception', 'stealth'],
    actionFamilies: [{ definitionId: 'save' as const, familyId: 'breath-weapon' as const }],
  },
}

const useLanguageVocabularyMock = vi.mocked(useLanguageVocabulary)
const useSenseVocabularyMock = vi.mocked(useSenseVocabulary)
const useSizeVocabularyMock = vi.mocked(useSizeVocabulary)
const useSkillProficienciesMock = vi.mocked(useSkillProficiencies)

function mockIdleVocabularyQueries() {
  useLanguageVocabularyMock.mockReturnValue({
    vocabulary: undefined,
  } as unknown as ReturnType<typeof useLanguageVocabulary>)
  useSenseVocabularyMock.mockReturnValue({
    vocabulary: undefined,
    isPending: false,
    isError: false,
    refetch: vi.fn(),
  } as unknown as ReturnType<typeof useSenseVocabulary>)
  useSizeVocabularyMock.mockReturnValue({
    vocabulary: undefined,
    isPending: false,
    isError: false,
    refetch: vi.fn(),
  } as unknown as ReturnType<typeof useSizeVocabulary>)
  useSkillProficienciesMock.mockReturnValue({
    data: undefined,
    isPending: false,
    isError: false,
    refetch: vi.fn(),
  } as unknown as ReturnType<typeof useSkillProficiencies>)
}

function mockCreatureTypeVocabularyQueries() {
  const languageVocabulary = buildSeedLanguageVocabulary()
  const senseVocabulary = buildSeedVocabulary(SENSE_SET_ID, buildLabelActiveVocabulary)
  const sizeVocabulary = buildSeedVocabulary(CREATURE_SIZE_SET_ID, buildLabelActiveVocabulary)

  useLanguageVocabularyMock.mockReturnValue({
    vocabulary: languageVocabulary,
  } as unknown as ReturnType<typeof useLanguageVocabulary>)
  useSenseVocabularyMock.mockReturnValue({
    vocabulary: senseVocabulary,
    isPending: false,
    isError: false,
    refetch: vi.fn(),
  } as unknown as ReturnType<typeof useSenseVocabulary>)
  useSizeVocabularyMock.mockReturnValue({
    vocabulary: sizeVocabulary,
    isPending: false,
    isError: false,
    refetch: vi.fn(),
  } as unknown as ReturnType<typeof useSizeVocabulary>)
  useSkillProficienciesMock.mockReturnValue({
    data: [
      { slug: 'perception', name: 'Perception', description: '' },
      { slug: 'stealth', name: 'Stealth', description: '' },
    ],
    isPending: false,
    isError: false,
    refetch: vi.fn(),
  } as unknown as ReturnType<typeof useSkillProficiencies>)
}

beforeEach(() => {
  mockRulesetLookup = resolvedRulesetLookup
  mockIdleVocabularyQueries()
})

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

describe('VocabularyEntrySheet', () => {
  it('renders a fresh create form with the campaign helper line', () => {
    renderWithProviders(
      <VocabularyEntrySheet
        open
        onOpenChange={vi.fn()}
        mode="create"
        campaignId="camp_1"
        setId="damage-types"
        createHeadline="New damage type"
        isPending={false}
        onResult={vi.fn()}
      />,
    )

    expect(screen.getByRole('dialog', { name: 'New damage type' })).toBeInTheDocument()
    expect(
      screen.getByText('Custom entries appear as Custom in this campaign.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Create' })).toBeInTheDocument()
  })

  it('renders an edit session with save affordances', () => {
    renderWithProviders(
      <VocabularyEntrySheet
        open
        onOpenChange={vi.fn()}
        mode="edit"
        campaignId="camp_1"
        setId="damage-types"
        createHeadline="New damage type"
        entry={{
          id: 'fey-kin',
          label: 'Fey Kin',
          description: 'Otherworldly ancestry.',
          source: 'campaign',
          status: 'active',
          usedBy: 0,
        }}
        isPending={false}
        onResult={vi.fn()}
      />,
    )

    expect(screen.getByRole('dialog', { name: 'Edit Fey Kin' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeEnabled()
    expect(screen.getByDisplayValue('Fey Kin')).toBeInTheDocument()
  })

  it('enables save on edit after the body diverges from baseline', async () => {
    const user = userEvent.setup()

    renderWithProviders(
      <VocabularyEntrySheet
        open
        onOpenChange={vi.fn()}
        mode="edit"
        campaignId="camp_1"
        setId="damage-types"
        createHeadline="New damage type"
        entry={{
          id: 'fey-kin',
          label: 'Fey Kin',
          description: 'Otherworldly ancestry.',
          source: 'campaign',
          status: 'active',
          usedBy: 0,
        }}
        isPending={false}
        onResult={vi.fn()}
      />,
    )

    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled()
    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'x')
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled()
  })

  it('disables submit while pending', () => {
    renderWithProviders(
      <VocabularyEntrySheet
        open
        onOpenChange={vi.fn()}
        mode="create"
        campaignId="camp_1"
        setId="damage-types"
        createHeadline="New damage type"
        isPending
        onResult={vi.fn()}
      />,
    )

    expect(screen.getByRole('button', { name: 'Create' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled()
  })

  it('submits create values through the parent callback', async () => {
    const user = userEvent.setup()
    const onResult = vi.fn()

    renderWithProviders(
      <VocabularyEntrySheet
        open
        onOpenChange={vi.fn()}
        mode="create"
        campaignId="camp_1"
        setId="damage-types"
        createHeadline="New damage type"
        isPending={false}
        onResult={onResult}
      />,
    )

    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Construct')
    await user.click(screen.getByRole('button', { name: 'Create' }))

    expect(onResult).toHaveBeenCalled()
  })

  it('expands campaign availability in place without a nested dialog', async () => {
    const user = userEvent.setup()

    renderWithProviders(
      <VocabularyEntrySheet
        open
        onOpenChange={vi.fn()}
        mode="create"
        campaignId="camp_1"
        setId="damage-types"
        createHeadline="New damage type"
        isPending={false}
        onResult={vi.fn()}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Available' }))

    expect(screen.getByRole('switch', { name: 'Available in this campaign' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Done' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: 'Campaign availability' })).not.toBeInTheDocument()
    expect(screen.getAllByRole('dialog')).toHaveLength(1)
  })
})

describe('VocabularyEntrySheet creature type recommendations', () => {
  beforeEach(() => {
    mockCreatureTypeVocabularyQueries()
  })

  it('shows clear and restore label actions for dragon senses after the form mounts', async () => {
    renderWithProviders(
      <VocabularyEntrySheet
        open
        onOpenChange={vi.fn()}
        mode="edit"
        campaignId="camp_1"
        setId="creature-types"
        createHeadline="New creature type"
        entry={{
          ...dragonEntry,
          monsterRecommendations: {
            ...dragonEntry.monsterRecommendations,
            senseIds: ['darkvision'],
          },
        }}
        isPending={false}
        onResult={vi.fn()}
      />,
    )

    expect(screen.getByRole('dialog', { name: 'Edit Dragon' })).toBeInTheDocument()

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: 'Clear senses recommendations' }),
      ).toBeInTheDocument()
    })
    expect(screen.getByRole('button', { name: 'Restore defaults for senses' })).toBeInTheDocument()
  })

  it('restores senses to seed defaults after ruleset lookup resolves', async () => {
    const user = userEvent.setup()
    const onResult = vi.fn().mockResolvedValue(undefined)
    const onOpenChange = vi.fn()

    mockRulesetLookup = { status: 'unresolved', reason: 'loading' }

    const entry = {
      ...dragonEntry,
      monsterRecommendations: {
        ...dragonEntry.monsterRecommendations,
        senseIds: ['darkvision'],
      },
    }

    const sheetProps = {
      open: true,
      onOpenChange,
      mode: 'edit' as const,
      campaignId: 'camp_1',
      setId: 'creature-types' as const,
      createHeadline: 'New creature type',
      entry,
      isPending: false,
      onResult,
    }

    const { rerender } = renderWithProviders(<VocabularyEntrySheet {...sheetProps} />)

    expect(screen.getByRole('dialog', { name: 'Edit Dragon' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Restore defaults for senses' })).toBeDisabled()

    mockRulesetLookup = resolvedRulesetLookup
    rerender(<VocabularyEntrySheet {...sheetProps} />)

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Restore defaults for senses' })).toBeEnabled()
    })

    await user.click(screen.getByRole('button', { name: 'Restore defaults for senses' }))
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(onResult).toHaveBeenCalled())
    expect(onResult.mock.calls[0]?.[0]).toMatchObject({
      kind: 'patch',
      patch: {
        monsterRecommendations: { senseIds: ['darkvision', 'blindsight'] },
      },
    })
  })

  it('restores senses to seed defaults after clear once ruleset lookup has resolved', async () => {
    const user = userEvent.setup()
    const onResult = vi.fn().mockResolvedValue(undefined)

    mockRulesetLookup = { status: 'unresolved', reason: 'loading' }

    const entry = {
      ...dragonEntry,
      monsterRecommendations: {
        ...dragonEntry.monsterRecommendations,
        senseIds: ['darkvision'],
      },
    }

    const sheetProps = {
      open: true,
      onOpenChange: vi.fn(),
      mode: 'edit' as const,
      campaignId: 'camp_1',
      setId: 'creature-types' as const,
      createHeadline: 'New creature type',
      entry,
      isPending: false,
      onResult,
    }

    const { rerender } = renderWithProviders(<VocabularyEntrySheet {...sheetProps} />)

    mockRulesetLookup = resolvedRulesetLookup
    rerender(<VocabularyEntrySheet {...sheetProps} />)

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Clear senses recommendations' })).toBeEnabled()
    })

    await user.click(screen.getByRole('button', { name: 'Clear senses recommendations' }))
    await user.click(screen.getByRole('button', { name: 'Restore defaults for senses' }))
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(onResult).toHaveBeenCalled())
    expect(onResult.mock.calls[0]?.[0]).toMatchObject({
      kind: 'patch',
      patch: {
        monsterRecommendations: { senseIds: ['darkvision', 'blindsight'] },
      },
    })
  })

  it('clears senses and submits an explicit empty array for senses', async () => {
    const user = userEvent.setup()
    const onResult = vi.fn().mockResolvedValue(undefined)

    renderWithProviders(
      <VocabularyEntrySheet
        open
        onOpenChange={vi.fn()}
        mode="edit"
        campaignId="camp_1"
        setId="creature-types"
        createHeadline="New creature type"
        entry={dragonEntry}
        isPending={false}
        onResult={onResult}
      />,
    )

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: 'Clear senses recommendations' }),
      ).toBeInTheDocument()
    })

    await user.click(screen.getByRole('button', { name: 'Clear senses recommendations' }))
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(onResult).toHaveBeenCalled())
    const result = onResult.mock.calls[0]?.[0]
    expect(result).toMatchObject({
      kind: 'patch',
      patch: { monsterRecommendations: { senseIds: [] } },
    })
  })

  it('shows try again with an accessible name when sense options fail to load', async () => {
    const user = userEvent.setup()
    const refetchSenses = vi.fn()
    mockCreatureTypeVocabularyQueries()
    useSenseVocabularyMock.mockReturnValue({
      vocabulary: undefined,
      isPending: false,
      isError: true,
      refetch: refetchSenses,
    } as unknown as ReturnType<typeof useSenseVocabulary>)

    renderWithProviders(
      <VocabularyEntrySheet
        open
        onOpenChange={vi.fn()}
        mode="edit"
        campaignId="camp_1"
        setId="creature-types"
        createHeadline="New creature type"
        entry={dragonEntry}
        isPending={false}
        onResult={vi.fn()}
      />,
    )

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Try loading senses again' })).toBeInTheDocument()
    })
    await user.click(screen.getByRole('button', { name: 'Try loading senses again' }))
    expect(refetchSenses).toHaveBeenCalled()
  })

  it('disables restore defaults while seed defaults are loading', async () => {
    mockRulesetLookup = { status: 'unresolved', reason: 'loading' }
    mockCreatureTypeVocabularyQueries()

    renderWithProviders(
      <VocabularyEntrySheet
        open
        onOpenChange={vi.fn()}
        mode="edit"
        campaignId="camp_1"
        setId="creature-types"
        createHeadline="New creature type"
        entry={{
          ...dragonEntry,
          monsterRecommendations: {
            ...dragonEntry.monsterRecommendations,
            senseIds: ['darkvision'],
          },
        }}
        isPending={false}
        onResult={vi.fn()}
      />,
    )

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: 'Restore defaults for senses' }),
      ).toBeInTheDocument()
    })
    expect(screen.getByRole('button', { name: 'Restore defaults for senses' })).toBeDisabled()
  })

  it('submits create with all six monster recommendation fields populated', async () => {
    const user = userEvent.setup()
    const onResult = vi.fn().mockResolvedValue(undefined)
    mockCreatureTypeVocabularyQueries()

    renderWithProviders(
      <VocabularyEntrySheet
        open
        onOpenChange={vi.fn()}
        mode="create"
        campaignId="camp_1"
        setId="creature-types"
        createHeadline="New creature type"
        isPending={false}
        onResult={onResult}
      />,
    )

    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Lurker')

    await user.click(screen.getByRole('checkbox', { name: 'Lawful Good' }))
    await user.click(screen.getByRole('checkbox', { name: 'Medium' }))

    await user.click(screen.getByRole('combobox', { name: 'Senses' }))
    await user.click(await screen.findByRole('option', { name: 'Darkvision' }))

    await user.click(screen.getByRole('combobox', { name: 'Skills' }))
    await user.click(await screen.findByRole('option', { name: 'Perception' }))

    await user.click(screen.getByRole('combobox', { name: 'Languages' }))
    await user.click(await screen.findByRole('option', { name: 'Common' }))

    await user.click(screen.getByRole('checkbox', { name: 'Breath Weapon' }))

    await user.click(screen.getByRole('button', { name: 'Create' }))

    await waitFor(() => expect(onResult).toHaveBeenCalled())
    expect(onResult.mock.calls[0]?.[0]).toMatchObject({
      kind: 'create',
      values: {
        label: 'Lurker',
        languageAffinities: ['common'],
        monsterRecommendations: {
          alignments: ['lg'],
          sizeIds: ['medium'],
          senseIds: ['darkvision'],
          skillRefs: ['perception'],
          actionFamilies: [{ definitionId: 'save' as const, familyId: 'breath-weapon' as const }],
        },
      },
    })
  })

  it('uses compact presentation density in the creature-type drawer', async () => {
    mockCreatureTypeVocabularyQueries()
    renderWithProviders(
      <VocabularyEntrySheet
        open
        onOpenChange={vi.fn()}
        mode="create"
        campaignId="camp_1"
        setId="creature-types"
        createHeadline="New creature type"
        isPending={false}
        onResult={vi.fn()}
      />,
    )

    await waitFor(() => {
      expect(document.querySelector('[data-field-presentation-size="sm"]')).toBeInTheDocument()
    })
  })

  it('keeps the drawer open and disables save after a concurrent save conflict', async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    const onResult = vi
      .fn()
      .mockRejectedValue(new ApiError(409, 'conflict', 'Someone else saved first.'))

    renderWithProviders(
      <VocabularyEntrySheet
        open
        onOpenChange={onOpenChange}
        mode="edit"
        campaignId="camp_1"
        setId="creature-types"
        createHeadline="New creature type"
        entry={dragonEntry}
        isPending={false}
        onResult={onResult}
      />,
    )

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled()
    })

    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'x')

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled()
    })

    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => {
      expect(screen.getByText(/Someone else changed these game terms/i)).toBeInTheDocument()
    })
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled()
    expect(screen.getByRole('dialog', { name: 'Edit Dragon' })).toBeInTheDocument()
    expect(onOpenChange).not.toHaveBeenCalledWith(false)
  })
})
