import type { ReactElement } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { CampaignOverviewMemberRow } from '../campaign-overview-member-row'

vi.mock('../../../hooks/use-remove-incomplete-campaign-member', () => ({
  useRemoveIncompleteCampaignMember: () => ({
    mutateAsync: vi.fn(),
    isPending: false,
  }),
}))

function renderRow(ui: ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>)
}

describe('CampaignOverviewMemberRow', () => {
  it('offers remove only for onboarding_incomplete members', () => {
    renderRow(
      <CampaignOverviewMemberRow
        campaignId="camp_1"
        member={{
          id: 'member_1',
          displayName: 'Player One',
          role: 'pc',
          onboardingState: 'onboarding_incomplete',
        }}
      />,
    )

    expect(screen.getByRole('button', { name: 'Open actions for Player One' })).toBeInTheDocument()
  })

  it('does not offer remove for membership repair or integrity rows', () => {
    const { rerender } = renderRow(
      <CampaignOverviewMemberRow
        campaignId="camp_1"
        member={{
          id: 'member_repair',
          displayName: 'Repair Player',
          role: 'pc',
          onboardingState: 'membership_repair',
        }}
      />,
    )

    expect(screen.queryByRole('button', { name: 'Open actions for Repair Player' })).toBeNull()

    rerender(
      <QueryClientProvider
        client={
          new QueryClient({
            defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
          })
        }
      >
        <CampaignOverviewMemberRow
          campaignId="camp_1"
          member={{
            id: 'member_integrity',
            displayName: 'Broken Player',
            role: 'pc',
            onboardingState: 'membership_integrity',
          }}
        />
      </QueryClientProvider>,
    )

    expect(screen.queryByRole('button', { name: 'Open actions for Broken Player' })).toBeNull()
  })
})
