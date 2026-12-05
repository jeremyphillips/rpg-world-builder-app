import { StrictMode, type ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import { QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'

import {
  createEmptyCharacterBuilderDraft,
  indexCharacterBuildCatalog,
  resolveCharacterBuilderDraftKey,
  resolveCharacterBuilderDraftScope,
} from '@rpg/contracts'

import { sessionQueryKey } from '@/features/auth'
import { makeTestQueryClient } from '@/test/render'
import { makeAuthMe, makeSessionUser } from '@/test/fixtures/session'
import { populatedBuilderCatalog } from '@/test/fixtures/factories/additional/character-build-catalog'

import { createCampaignPcBuilderContextFixture } from '../../lib/fixtures/character-builder-fixtures'
import {
  getCharacterBuilderStore,
  resetCharacterBuilderStoreCache,
} from '../../store/character-builder-store'
import { useBuilderSession } from '../use-builder-session'

function installSessionStorageMock(): void {
  const storage = new Map<string, string>()
  vi.stubGlobal('sessionStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => {
      storage.set(key, value)
    },
    removeItem: (key: string) => {
      storage.delete(key)
    },
    clear: () => {
      storage.clear()
    },
  })
}

function createStrictSessionWrapper(queryClient: ReturnType<typeof makeTestQueryClient>) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <StrictMode>
        <QueryClientProvider client={queryClient}>
          <MemoryRouter>{children}</MemoryRouter>
        </QueryClientProvider>
      </StrictMode>
    )
  }
}

describe('useBuilderSession', () => {
  beforeEach(() => {
    installSessionStorageMock()
    sessionStorage.clear()
    resetCharacterBuilderStoreCache()
  })

  it('applies seed and level reconciliation once under StrictMode', async () => {
    const userId = 'u1'
    const context = createCampaignPcBuilderContextFixture({ catalog: populatedBuilderCatalog })
    const catalogIndex = indexCharacterBuildCatalog(populatedBuilderCatalog)
    const scope = resolveCharacterBuilderDraftScope(context, userId)
    expect(scope).not.toBeNull()

    const storageKey = resolveCharacterBuilderDraftKey(scope!, { surface: context.surface })
    const store = getCharacterBuilderStore(storageKey, scope!)
    const commitDraftSpy = vi.spyOn(store.getState(), 'commitDraft')

    const builderSeed = {
      ...createEmptyCharacterBuilderDraft(),
      identity: { name: 'Seeded hero' },
    }
    const onBuilderSeedApplied = vi.fn()

    const queryClient = makeTestQueryClient()
    queryClient.setQueryData(sessionQueryKey, makeAuthMe(makeSessionUser({ id: userId })))

    renderHook(
      () =>
        useBuilderSession({
          context,
          catalogIndex,
          builderSeed,
          onBuilderSeedApplied,
          onSubmit: async () => '/characters/1',
          onSubmitError: () => {},
        }),
      { wrapper: createStrictSessionWrapper(queryClient) },
    )

    await waitFor(() => {
      expect(onBuilderSeedApplied).toHaveBeenCalledTimes(1)
    })

    await waitFor(() => {
      expect(store.getState().draft.class.level).toBe(3)
    })

    const seedCommits = commitDraftSpy.mock.calls.filter(
      ([draft]) => draft.identity.name === 'Seeded hero' && draft.class.level === 1,
    )
    const levelCommits = commitDraftSpy.mock.calls.filter(([draft]) => draft.class.level === 3)

    expect(seedCommits).toHaveLength(1)
    expect(levelCommits).toHaveLength(1)
    expect(commitDraftSpy).toHaveBeenCalledTimes(2)
  })

  it('ignores duplicate submit while already submitting', async () => {
    const userId = 'u1'
    const context = createCampaignPcBuilderContextFixture({ catalog: populatedBuilderCatalog })
    const catalogIndex = indexCharacterBuildCatalog(populatedBuilderCatalog)

    const queryClient = makeTestQueryClient()
    queryClient.setQueryData(sessionQueryKey, makeAuthMe(makeSessionUser({ id: userId })))

    let resolveSubmit: (() => void) | undefined
    const onSubmit = vi.fn(
      () =>
        new Promise<string>((resolve) => {
          resolveSubmit = () => resolve('/characters/1')
        }),
    )

    const { result } = renderHook(
      () =>
        useBuilderSession({
          context,
          catalogIndex,
          onSubmit,
          onSubmitError: () => {},
        }),
      { wrapper: createStrictSessionWrapper(queryClient) },
    )

    await waitFor(() => {
      expect(result.current.phase).toBe('editing')
    })

    result.current.actions.requestSubmit()
    result.current.actions.requestSubmit()

    await waitFor(() => {
      expect(result.current.phase).toBe('submitting')
    })
    expect(onSubmit).toHaveBeenCalledTimes(1)

    resolveSubmit?.()
    await waitFor(() => {
      expect(result.current.phase).toBe('editing')
    })
  })
})
