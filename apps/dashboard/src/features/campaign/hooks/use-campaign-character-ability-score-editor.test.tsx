/**
 * @vitest-environment jsdom
 */
import type { ReactNode } from 'react'
import { act, renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { describe, expect, it, vi, beforeEach } from 'vitest'

import { useCampaignCharacterAbilityScoreEditor } from './use-campaign-character-ability-score-editor'

const patchCampaignCharacterAbilityScore = vi.fn()

vi.mock('../api/campaign-character-client', () => ({
  patchCampaignCharacterAbilityScore: (...args: unknown[]) =>
    patchCampaignCharacterAbilityScore(...args),
}))

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })

  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  }
}

describe('useCampaignCharacterAbilityScoreEditor', () => {
  beforeEach(() => {
    patchCampaignCharacterAbilityScore.mockReset()
  })

  it('does not PATCH when the score is outside the local character range', async () => {
    const { result } = renderHook(
      () =>
        useCampaignCharacterAbilityScoreEditor('campaign-1', 'character-1', {
          str: 10,
        }),
      { wrapper: createWrapper() },
    )

    await act(async () => {
      await result.current?.onCommit('str', 999)
    })

    expect(patchCampaignCharacterAbilityScore).not.toHaveBeenCalled()
    expect(result.current?.abilityScores.str).toBe(10)
  })

  it('surfaces PATCH failures and restores the saved score', async () => {
    patchCampaignCharacterAbilityScore.mockRejectedValue(
      new Error('Could not update ability score.'),
    )

    const { result } = renderHook(
      () =>
        useCampaignCharacterAbilityScoreEditor('campaign-1', 'character-1', {
          str: 10,
        }),
      { wrapper: createWrapper() },
    )

    await act(async () => {
      await result.current?.onCommit('str', 12)
    })

    await waitFor(() => {
      expect(result.current?.abilityScores.str).toBe(10)
      expect(result.current?.getCommitError?.('str')).toBe('Could not update ability score.')
    })
    expect(patchCampaignCharacterAbilityScore).toHaveBeenCalledTimes(1)
  })

  it('clears commit errors when navigating to another character', async () => {
    patchCampaignCharacterAbilityScore.mockRejectedValue(new Error('Rejected for character 1'))

    const { result, rerender } = renderHook(
      ({ characterId }: { characterId: string }) =>
        useCampaignCharacterAbilityScoreEditor('campaign-1', characterId, {
          str: 10,
        }),
      {
        wrapper: createWrapper(),
        initialProps: { characterId: 'character-1' },
      },
    )

    await act(async () => {
      await result.current?.onCommit('str', 12)
    })

    await waitFor(() => {
      expect(result.current?.getCommitError?.('str')).toBe('Rejected for character 1')
    })

    rerender({ characterId: 'character-2' })

    await waitFor(() => {
      expect(result.current?.getCommitError?.('str')).toBeUndefined()
    })
  })
})
