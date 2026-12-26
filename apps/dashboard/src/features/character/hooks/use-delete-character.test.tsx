import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'

import { campaignsQueryKey } from '@/features/campaign'

import { deleteCharacter, getCharacterRoutingContext } from '../api/character-client'
import { useDeleteCharacter } from './use-delete-character'
import { charactersQueryKey } from './use-characters'

const invalidateControlMock = vi.hoisted(() => vi.fn(async () => undefined))

vi.mock('../api/character-client', () => ({
  deleteCharacter: vi.fn(),
  getCharacterRoutingContext: vi.fn(),
}))

vi.mock('@/features/campaign/lib/characters/invalidate-campaign-character-control-queries', () => ({
  invalidateCampaignCharacterControlQueries: invalidateControlMock,
}))

const deleteMock = vi.mocked(deleteCharacter)
const routingContextMock = vi.mocked(getCharacterRoutingContext)

describe('useDeleteCharacter', () => {
  let queryClient: QueryClient

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    })
    deleteMock.mockReset()
    routingContextMock.mockReset()
    invalidateControlMock.mockClear()
    routingContextMock.mockResolvedValue({ openCampaign: { id: 'camp-open' } })
    deleteMock.mockResolvedValue({ status: 'deleted' })
    queryClient.setQueryData(campaignsQueryKey, [
      {
        id: 'camp-open',
        controlledCharacterId: 'char-1',
        openControlledCharacterIds: ['char-1'],
      },
    ])
  })

  function wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  }

  it('invalidates campaign control queries after a successful delete', async () => {
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')
    const { result } = renderHook(() => useDeleteCharacter(), { wrapper })

    result.current.mutate('char-1')

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    await waitFor(() => expect(invalidateControlMock).toHaveBeenCalled())

    expect(routingContextMock).toHaveBeenCalledWith('char-1')
    expect(invalidateControlMock).toHaveBeenCalledWith(queryClient, {
      campaignId: 'camp-open',
      characterId: 'char-1',
    })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: charactersQueryKey })
  })
})
