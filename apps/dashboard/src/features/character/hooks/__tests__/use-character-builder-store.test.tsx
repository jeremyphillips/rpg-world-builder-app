import { describe, expect, it, vi } from 'vitest'
import { renderHook } from '@testing-library/react'

import { useCharacterBuilderStore } from '../use-character-builder-store'
import { resetCharacterBuilderStoreCache } from '../../store/character-builder-store'

vi.mock('@/features/auth', () => ({
  useSession: () => ({ data: undefined }),
}))

describe('useCharacterBuilderStore', () => {
  it('returns scope-pending snapshot values without a resolved draft scope', () => {
    resetCharacterBuilderStoreCache()

    const { result: hydrated } = renderHook(() =>
      useCharacterBuilderStore(null, (state) => state._hasHydrated),
    )
    const { result: name } = renderHook(() =>
      useCharacterBuilderStore(null, (state) => state.draft.identity.name),
    )

    expect(hydrated.current).toBe(false)
    expect(name.current ?? '').toBe('')
  })
})
