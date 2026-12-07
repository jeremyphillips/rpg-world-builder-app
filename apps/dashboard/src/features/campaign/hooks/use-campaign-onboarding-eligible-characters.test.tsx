import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { campaignsQueryKey } from './use-campaigns'
import { useCompleteCampaignOnboarding } from './use-campaign-onboarding-eligible-characters'

const completeCampaignOnboarding = vi.fn()

vi.mock('../api/campaign-onboarding-client', () => ({
  completeCampaignOnboarding: (...args: unknown[]) => completeCampaignOnboarding(...args),
  fetchCampaignEligibleCharacters: vi.fn(),
  fetchCampaignOnboardingContext: vi.fn(),
}))

describe('useCompleteCampaignOnboarding', () => {
  it('invalidates the campaigns list after completion', async () => {
    completeCampaignOnboarding.mockResolvedValueOnce({
      outcome: 'applied',
      campaignId: 'camp_1',
      characterId: 'char_1',
    })

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    })
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')

    const { result } = renderHook(() => useCompleteCampaignOnboarding('camp_1'), {
      wrapper: ({ children }) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      ),
    })

    await result.current.mutateAsync({ source: 'existing', characterId: 'char_1' })

    await waitFor(() => {
      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: campaignsQueryKey })
    })
  })

  it('invalidates character control queries using currentCharacterId for already_complete', async () => {
    completeCampaignOnboarding.mockResolvedValueOnce({
      outcome: 'already_complete',
      campaignId: 'camp_1',
      currentCharacterId: 'char_existing',
    })

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    })
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')

    const { result } = renderHook(() => useCompleteCampaignOnboarding('camp_1'), {
      wrapper: ({ children }) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      ),
    })

    await result.current.mutateAsync({ source: 'new', draft: { name: 'Draft' } as never })

    await waitFor(() => {
      expect(invalidateSpy).toHaveBeenCalledWith({
        queryKey: ['campaigns', 'camp_1', 'characters', 'char_existing'],
      })
    })
  })
})
