import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClientProvider } from '@tanstack/react-query'

import { renderWithDataRouter } from '@/lib/test-router'
import { makeCampaignListItem } from '@/test/fixtures/campaigns'
import { makeTestQueryClient } from '@/test/render'

const updateCampaignMutateAsync = vi.hoisted(() => vi.fn())

vi.mock('../api/campaign-client', () => ({
  listCampaigns: vi.fn(),
  updateCampaign: vi.fn(),
}))

vi.mock('@/features/content/locations/hooks/use-locations', () => ({
  useLocations: vi.fn(() => ({ data: [] })),
}))

vi.mock('@/lib/notify', () => ({
  notifySaveSuccess: vi.fn(),
}))

vi.mock('@/lib/form-unsaved-changes-guard', () => ({
  FormUnsavedChangesGuard: () => null,
}))

vi.mock('../hooks/use-update-campaign', () => ({
  useUpdateCampaign: () => ({
    mutateAsync: updateCampaignMutateAsync,
    isPending: false,
  }),
}))

import {
  listCampaigns as listCampaignsFn,
  updateCampaign as updateCampaignFn,
} from '../api/campaign-client'
import * as apiClient from '@/lib/api-client'
import { CampaignSettings } from './campaign-settings'

const listCampaigns = vi.mocked(listCampaignsFn)
const updateCampaign = vi.mocked(updateCampaignFn)

const campaign = makeCampaignListItem({
  identity: { name: 'Sunless Citadel', description: 'A dungeon delve.' },
  configuration: {
    flavor: {
      playStyle: ['dungeon_crawl'],
      mood: ['heroic'],
    },
  },
})

function renderSettings(campaignId = 'c1') {
  const queryClient = makeTestQueryClient()

  return renderWithDataRouter(
    [
      {
        path: '/campaigns/:campaignId/settings',
        element: (
          <QueryClientProvider client={queryClient}>
            <CampaignSettings />
          </QueryClientProvider>
        ),
      },
    ],
    { initialEntries: [`/campaigns/${campaignId}/settings`] },
  )
}

describe('CampaignSettings', () => {
  beforeEach(() => {
    listCampaigns.mockReset()
    updateCampaign.mockReset()
    updateCampaignMutateAsync.mockReset()
    listCampaigns.mockResolvedValue([campaign])
    updateCampaignMutateAsync.mockResolvedValue(campaign)
    vi.spyOn(apiClient, 'uploadFile').mockResolvedValue('banner.webp')
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('pre-fills the campaign name from the loaded campaign', async () => {
    renderSettings()
    expect(await screen.findByDisplayValue('Sunless Citadel')).toBeInTheDocument()
    expect(screen.getByDisplayValue('A dungeon delve.')).toBeInTheDocument()
  })

  it('shows identity, flavor, and world tabs', async () => {
    renderSettings()
    await screen.findByDisplayValue('Sunless Citadel')
    expect(screen.getByRole('button', { name: 'Identity' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Flavor' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'World' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Rules' })).not.toBeInTheDocument()
  })

  it('uses document scroll without a bounded inner scroll body', async () => {
    const { container } = renderSettings()
    await screen.findByDisplayValue('Sunless Citadel')
    expect(container.querySelector('.form-scroll-body-container')).toBeNull()
    expect(container.querySelector('.overflow-y-auto')).toBeNull()
    expect(screen.getByRole('toolbar', { name: 'Form actions' })).toHaveClass(
      'ui-form-actions-bar--sticky',
    )
    expect(screen.getByRole('toolbar', { name: 'Form actions' })).not.toHaveClass(
      'ui-form-actions-bar--docked',
    )
  })

  it('shows the campaign images field on the identity tab', async () => {
    renderSettings()
    await screen.findByDisplayValue('Sunless Citadel')
    expect(screen.getAllByText('Campaign images')).toHaveLength(1)
    expect(screen.getByRole('button', { name: 'Add images' })).toBeInTheDocument()
    expect(screen.queryByText(/^Images$/)).not.toBeInTheDocument()
  })

  it('wraps identity fields in one shared field container', async () => {
    renderSettings()
    const nameInput = await screen.findByDisplayValue('Sunless Citadel')
    const descriptionInput = screen.getByDisplayValue('A dungeon delve.')
    const sharedShell = nameInput.closest('.bg-field-container')
    expect(sharedShell).toBeInstanceOf(HTMLElement)
    expect(descriptionInput.closest('.bg-field-container')).toBe(sharedShell)
    expect(sharedShell).toContainElement(screen.getByText('Campaign images'))
    expect(sharedShell?.querySelectorAll('.bg-field-container')).toHaveLength(0)
  })

  it('calls updateCampaign with identity and flavor on submit', async () => {
    const user = userEvent.setup()
    renderSettings()

    await screen.findByDisplayValue('Sunless Citadel')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(updateCampaignMutateAsync).toHaveBeenCalledTimes(1))
    expect(updateCampaignMutateAsync.mock.lastCall?.[0]).toEqual({
      name: 'Sunless Citadel',
      description: 'A dungeon delve.',
      media: { revision: 0, images: [], roles: {} },
      flavor: {
        playStyle: ['dungeon_crawl'],
        mood: ['heroic'],
      },
      settings: { primaryWorldId: null },
    })
  })

  it('shows not found when the campaign id is missing from the list', async () => {
    renderSettings('missing')
    expect(await screen.findByRole('alert')).toHaveTextContent('Campaign not found.')
  })
})
