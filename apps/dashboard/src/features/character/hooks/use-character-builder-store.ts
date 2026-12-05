import { useCallback, useMemo, useSyncExternalStore } from 'react'

import { createEmptyCharacterBuilderDraft, type CharacterBuildContext } from '@rpg/contracts'
import {
  resolveCharacterBuilderDraftKey,
  resolveCharacterBuilderDraftScope,
  type CharacterBuilderDraftScope,
} from '@rpg/contracts'

import { useSession } from '@/features/auth'

import {
  getCharacterBuilderStore,
  type CharacterBuilderStore,
  type CharacterBuilderStoreHookState,
} from '../store/character-builder-store'

const DASHBOARD_BUILDER_SURFACE = 'dashboard' as const

type CharacterBuilderContextSlice = Pick<
  CharacterBuildContext,
  'characterKind' | 'rulesScope'
> | null

const SCOPE_PENDING_STORE_SNAPSHOT: CharacterBuilderStoreHookState = {
  draft: createEmptyCharacterBuilderDraft(),
  hasPendingRestore: false,
  pendingRestoredDraft: null,
  rejectedDraftRestoreReason: null,
  _hasHydrated: false,
  clearRejectedDraftRestore: () => {},
}

function useCharacterBuilderDraftScope(
  context: CharacterBuilderContextSlice,
): CharacterBuilderDraftScope | null {
  const { data: session } = useSession()

  return useMemo(
    () => (context ? resolveCharacterBuilderDraftScope(context, session?.user.id) : null),
    [context?.characterKind, context?.rulesScope, session?.user.id],
  )
}

function useCharacterBuilderStoreInstance(
  context: CharacterBuilderContextSlice,
): CharacterBuilderStore | null {
  const scope = useCharacterBuilderDraftScope(context)
  const storageKey = scope
    ? resolveCharacterBuilderDraftKey(scope, { surface: DASHBOARD_BUILDER_SURFACE })
    : null

  return useMemo(
    () => (storageKey && scope ? getCharacterBuilderStore(storageKey, scope) : null),
    [scope, storageKey],
  )
}

export function useCharacterBuilderStore<T>(
  context: CharacterBuilderContextSlice,
  selector: (state: CharacterBuilderStoreHookState) => T,
): T {
  const store = useCharacterBuilderStoreInstance(context)

  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      if (!store) {
        return () => {}
      }
      return store.subscribe(onStoreChange)
    },
    [store],
  )

  const getSnapshot = useCallback(() => {
    const snapshot: CharacterBuilderStoreHookState = store
      ? {
          draft: store.getState().draft,
          hasPendingRestore: store.getState().hasPendingRestore,
          pendingRestoredDraft: store.getState().pendingRestoredDraft,
          rejectedDraftRestoreReason: store.getState().rejectedDraftRestoreReason,
          _hasHydrated: store.getState()._hasHydrated,
          clearRejectedDraftRestore: store.getState().clearRejectedDraftRestore,
        }
      : SCOPE_PENDING_STORE_SNAPSHOT
    return selector(snapshot)
  }, [selector, store])

  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
}

export function useCharacterBuilderStoreApi(
  context: CharacterBuilderContextSlice,
): CharacterBuilderStore | null {
  return useCharacterBuilderStoreInstance(context)
}

export function useCharacterBuilderStorageKey(
  context: CharacterBuilderContextSlice,
): string | null {
  const scope = useCharacterBuilderDraftScope(context)
  return scope
    ? resolveCharacterBuilderDraftKey(scope, { surface: DASHBOARD_BUILDER_SURFACE })
    : null
}

export function useCharacterBuilderDraftScopeFromContext(
  context: CharacterBuilderContextSlice,
): CharacterBuilderDraftScope | null {
  return useCharacterBuilderDraftScope(context)
}
