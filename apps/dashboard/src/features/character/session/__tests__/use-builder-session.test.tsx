import { StrictMode, type ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import { QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'

import * as contracts from '@rpg/contracts'
import {
  createEmptyCharacterBuilderDraft,
  indexCharacterBuildCatalog,
  resolutionChoiceSets,
  resolveCharacterBuild,
  resolveCharacterBuilderDraftKey,
  resolveCharacterBuilderDraftScope,
  resolveEffectiveBuilderSteps,
} from '@rpg/contracts'

import { pickSpecies } from '@/features/content'
import { sessionQueryKey } from '@/features/auth'
import { makeTestQueryClient } from '@/test/render'
import { makeAuthMe, makeSessionUser } from '@/test/fixtures/session'
import { populatedBuilderCatalog } from '@/test/fixtures/factories/additional/character-build-catalog'

import { createCampaignPcBuilderContextFixture } from '../../lib/fixtures/character-builder-fixtures'
import {
  getCharacterBuilderStore,
  resetCharacterBuilderStoreCache,
} from '../../store/character-builder-store'
import { BUILDER_SESSION_STALE_EQUIPMENT_RESULT } from '../apply-builder-session-edit.lib'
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

    const storageKey = resolveCharacterBuilderDraftKey(scope!, { surface: 'dashboard' })
    const store = getCharacterBuilderStore(storageKey, scope!)
    const commitDraftSpy = vi.spyOn(store.getState(), 'commitDraft')

    const seed = {
      ...createEmptyCharacterBuilderDraft(),
      identity: { name: 'Seeded hero' },
    }
    const onSeedApplied = vi.fn()

    const queryClient = makeTestQueryClient()
    queryClient.setQueryData(sessionQueryKey, makeAuthMe(makeSessionUser({ id: userId })))

    renderHook(
      () =>
        useBuilderSession({
          context,
          catalogIndex,
          seed,
          onSeedApplied,
          onSubmit: async () => {},
          onSubmitError: () => {},
        }),
      { wrapper: createStrictSessionWrapper(queryClient) },
    )

    await waitFor(() => {
      expect(onSeedApplied).toHaveBeenCalledTimes(1)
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
        new Promise<void>((resolve) => {
          resolveSubmit = () => resolve()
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

  it('leaves the builder store draft when unmount cancels submit_success after persist resolves (R19)', async () => {
    const userId = 'u1'
    const context = createCampaignPcBuilderContextFixture({ catalog: populatedBuilderCatalog })
    const catalogIndex = indexCharacterBuildCatalog(populatedBuilderCatalog)
    const scope = resolveCharacterBuilderDraftScope(context, userId)
    expect(scope).not.toBeNull()

    const storageKey = resolveCharacterBuilderDraftKey(scope!, { surface: 'dashboard' })
    const store = getCharacterBuilderStore(storageKey, scope!)
    const clearDraftSpy = vi.spyOn(store.getState(), 'clearDraft')

    const queryClient = makeTestQueryClient()
    queryClient.setQueryData(sessionQueryKey, makeAuthMe(makeSessionUser({ id: userId })))

    let resolveSubmit: (() => void) | undefined
    const onSubmit = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveSubmit = resolve
        }),
    )

    const { result, unmount } = renderHook(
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

    result.current.actions.applyFieldPatch({ identity: { name: 'Persisted hero' } })
    result.current.actions.requestSubmit()

    await waitFor(() => {
      expect(result.current.phase).toBe('submitting')
    })

    resolveSubmit?.()
    unmount()

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1)
    })
    expect(clearDraftSpy).not.toHaveBeenCalled()
    expect(store.getState().draft.identity.name).toBe('Persisted hero')
  })

  it('retains draft in submit_failed when onSubmit throws so a resubmit can persist again (R19)', async () => {
    const userId = 'u1'
    const context = createCampaignPcBuilderContextFixture({ catalog: populatedBuilderCatalog })
    const catalogIndex = indexCharacterBuildCatalog(populatedBuilderCatalog)
    const scope = resolveCharacterBuilderDraftScope(context, userId)
    expect(scope).not.toBeNull()

    const storageKey = resolveCharacterBuilderDraftKey(scope!, { surface: 'dashboard' })
    const store = getCharacterBuilderStore(storageKey, scope!)
    const clearDraftSpy = vi.spyOn(store.getState(), 'clearDraft')

    const queryClient = makeTestQueryClient()
    queryClient.setQueryData(sessionQueryKey, makeAuthMe(makeSessionUser({ id: userId })))

    const onSubmitError = vi.fn()
    const onSubmit = vi
      .fn()
      .mockRejectedValueOnce(new Error('handoff failed after persist'))
      .mockResolvedValueOnce(undefined)

    const { result } = renderHook(
      () =>
        useBuilderSession({
          context,
          catalogIndex,
          onSubmit,
          onSubmitError,
        }),
      { wrapper: createStrictSessionWrapper(queryClient) },
    )

    await waitFor(() => {
      expect(result.current.phase).toBe('editing')
    })

    result.current.actions.requestSubmit()
    await waitFor(() => {
      expect(result.current.phase).toBe('submit_failed')
    })
    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(onSubmitError).toHaveBeenCalledTimes(1)
    expect(clearDraftSpy).not.toHaveBeenCalled()

    result.current.actions.requestSubmit()
    await waitFor(() => {
      expect(result.current.phase).toBe('editing')
    })
    expect(onSubmit).toHaveBeenCalledTimes(2)
  })

  it('commits choice selections to the character builder store', async () => {
    const userId = 'u1'
    const context = createCampaignPcBuilderContextFixture({ catalog: populatedBuilderCatalog })
    const catalogIndex = indexCharacterBuildCatalog(populatedBuilderCatalog)
    const scope = resolveCharacterBuilderDraftScope(context, userId)
    expect(scope).not.toBeNull()

    const storageKey = resolveCharacterBuilderDraftKey(scope!, { surface: 'dashboard' })
    const store = getCharacterBuilderStore(storageKey, scope!)
    const classId = populatedBuilderCatalog.classes[0]!.id
    const seed = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId, level: 1 as const },
    }

    const queryClient = makeTestQueryClient()
    queryClient.setQueryData(sessionQueryKey, makeAuthMe(makeSessionUser({ id: userId })))

    const { result } = renderHook(
      () =>
        useBuilderSession({
          context,
          catalogIndex,
          seed,
          onSubmit: async () => {},
          onSubmitError: () => {},
        }),
      { wrapper: createStrictSessionWrapper(queryClient) },
    )

    await waitFor(() => {
      expect(result.current.phase).toBe('editing')
    })

    const draft = result.current.draft!
    const resolution = result.current.resolution ?? resolveCharacterBuild(draft, context)
    const skillChoiceSet = (resolutionChoiceSets(resolution) ?? []).find(
      (choiceSet) => choiceSet.choiceType === 'skillProficiency' && choiceSet.max > 0,
    )
    expect(skillChoiceSet).toBeDefined()
    const eligibleId = skillChoiceSet!.options[0]?.id
    expect(eligibleId).toBeTruthy()

    result.current.actions.applyChoiceSelection(skillChoiceSet!.id, [eligibleId!])

    await waitFor(() => {
      expect(store.getState().draft.choiceSelections[skillChoiceSet!.id]).toEqual([eligibleId])
    })
  })

  it('commits equipment actions when the draft reference is still current', async () => {
    const userId = 'u1'
    const context = createCampaignPcBuilderContextFixture({ catalog: populatedBuilderCatalog })
    const catalogIndex = indexCharacterBuildCatalog(populatedBuilderCatalog)
    const scope = resolveCharacterBuilderDraftScope(context, userId)
    expect(scope).not.toBeNull()

    const storageKey = resolveCharacterBuilderDraftKey(scope!, { surface: 'dashboard' })
    const store = getCharacterBuilderStore(storageKey, scope!)

    const queryClient = makeTestQueryClient()
    queryClient.setQueryData(sessionQueryKey, makeAuthMe(makeSessionUser({ id: userId })))

    const { result } = renderHook(
      () =>
        useBuilderSession({
          context,
          catalogIndex,
          onSubmit: async () => {},
          onSubmitError: () => {},
        }),
      { wrapper: createStrictSessionWrapper(queryClient) },
    )

    await waitFor(() => {
      expect(result.current.phase).toBe('editing')
    })

    const draftAtAction = store.getState().draft
    const outcome = result.current.actions.applyEquipmentAction(
      { kind: 'skip_starting_equipment' },
      undefined,
      draftAtAction,
    )

    expect(outcome.status).toBe('applied')
    await waitFor(() => {
      expect(store.getState().draft.equipment?.skipped).toBe(true)
    })
  })

  it('rejects stale equipment actions without mutating draft or touch state', async () => {
    const userId = 'u1'
    const context = createCampaignPcBuilderContextFixture({ catalog: populatedBuilderCatalog })
    const catalogIndex = indexCharacterBuildCatalog(populatedBuilderCatalog)
    const scope = resolveCharacterBuilderDraftScope(context, userId)
    expect(scope).not.toBeNull()

    const storageKey = resolveCharacterBuilderDraftKey(scope!, { surface: 'dashboard' })
    const store = getCharacterBuilderStore(storageKey, scope!)

    const queryClient = makeTestQueryClient()
    queryClient.setQueryData(sessionQueryKey, makeAuthMe(makeSessionUser({ id: userId })))

    const { result } = renderHook(
      () =>
        useBuilderSession({
          context,
          catalogIndex,
          onSubmit: async () => {},
          onSubmitError: () => {},
        }),
      { wrapper: createStrictSessionWrapper(queryClient) },
    )

    await waitFor(() => {
      expect(result.current.phase).toBe('editing')
    })

    const staleDraft = store.getState().draft
    result.current.actions.applyFieldPatch({ identity: { name: 'Updated during async gap' } })

    await waitFor(() => {
      expect(store.getState().draft.identity.name).toBe('Updated during async gap')
    })

    const draftBeforeRetry = store.getState().draft
    const touchedBefore = [...draftBeforeRetry.touchedStepIds]

    const outcome = result.current.actions.applyEquipmentAction(
      { kind: 'skip_starting_equipment' },
      undefined,
      staleDraft,
    )

    expect(outcome).toEqual(BUILDER_SESSION_STALE_EQUIPMENT_RESULT)
    expect(store.getState().draft).toBe(draftBeforeRetry)
    expect(store.getState().draft.touchedStepIds).toEqual(touchedBefore)
    expect(store.getState().draft.equipment?.skipped).not.toBe(true)
  })

  it('clears choice selections in the store when proficiency picks are removed', async () => {
    const userId = 'u1'
    const context = createCampaignPcBuilderContextFixture({ catalog: populatedBuilderCatalog })
    const catalogIndex = indexCharacterBuildCatalog(populatedBuilderCatalog)
    const scope = resolveCharacterBuilderDraftScope(context, userId)
    expect(scope).not.toBeNull()

    const storageKey = resolveCharacterBuilderDraftKey(scope!, { surface: 'dashboard' })
    const store = getCharacterBuilderStore(storageKey, scope!)
    const classId = populatedBuilderCatalog.classes[0]!.id
    const seed = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId, level: 1 as const },
    }

    const queryClient = makeTestQueryClient()
    queryClient.setQueryData(sessionQueryKey, makeAuthMe(makeSessionUser({ id: userId })))

    const { result } = renderHook(
      () =>
        useBuilderSession({
          context,
          catalogIndex,
          seed,
          onSubmit: async () => {},
          onSubmitError: () => {},
        }),
      { wrapper: createStrictSessionWrapper(queryClient) },
    )

    await waitFor(() => {
      expect(result.current.phase).toBe('editing')
    })

    const draft = result.current.draft!
    const resolution = result.current.resolution ?? resolveCharacterBuild(draft, context)
    const skillChoiceSet = (resolutionChoiceSets(resolution) ?? []).find(
      (choiceSet) => choiceSet.choiceType === 'skillProficiency' && choiceSet.max > 0,
    )
    expect(skillChoiceSet).toBeDefined()
    const eligibleId = skillChoiceSet!.options[0]?.id
    expect(eligibleId).toBeTruthy()

    result.current.actions.applyChoiceSelection(skillChoiceSet!.id, [eligibleId!])
    await waitFor(() => {
      expect(store.getState().draft.choiceSelections[skillChoiceSet!.id]).toEqual([eligibleId])
    })

    result.current.actions.applyChoiceSelection(skillChoiceSet!.id, [])
    await waitFor(() => {
      expect(store.getState().draft.choiceSelections[skillChoiceSet!.id]).toEqual([])
    })
  })

  it('ignores ineligible choice selections without mutating the builder store', async () => {
    const userId = 'u1'
    const context = createCampaignPcBuilderContextFixture({ catalog: populatedBuilderCatalog })
    const catalogIndex = indexCharacterBuildCatalog(populatedBuilderCatalog)
    const scope = resolveCharacterBuilderDraftScope(context, userId)
    expect(scope).not.toBeNull()

    const storageKey = resolveCharacterBuilderDraftKey(scope!, { surface: 'dashboard' })
    const store = getCharacterBuilderStore(storageKey, scope!)
    const classId = populatedBuilderCatalog.classes[0]!.id
    const seed = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId, level: 1 as const },
    }

    const queryClient = makeTestQueryClient()
    queryClient.setQueryData(sessionQueryKey, makeAuthMe(makeSessionUser({ id: userId })))

    const { result } = renderHook(
      () =>
        useBuilderSession({
          context,
          catalogIndex,
          seed,
          onSubmit: async () => {},
          onSubmitError: () => {},
        }),
      { wrapper: createStrictSessionWrapper(queryClient) },
    )

    await waitFor(() => {
      expect(result.current.phase).toBe('editing')
    })

    const draftBefore = store.getState().draft
    const resolution = result.current.resolution ?? resolveCharacterBuild(draftBefore, context)
    const skillChoiceSet = (resolutionChoiceSets(resolution) ?? []).find(
      (choiceSet) => choiceSet.choiceType === 'skillProficiency' && choiceSet.max > 0,
    )
    expect(skillChoiceSet).toBeDefined()

    result.current.actions.applyChoiceSelection(skillChoiceSet!.id, ['not-a-real-option-id'])

    expect(store.getState().draft).toBe(draftBefore)
    expect(store.getState().draft.choiceSelections[skillChoiceSet!.id]).toBeUndefined()
  })

  it('advances from the store draft after a synchronous subclass commit', async () => {
    const userId = 'u1'
    const context = createCampaignPcBuilderContextFixture({ catalog: populatedBuilderCatalog })
    const catalogIndex = indexCharacterBuildCatalog(populatedBuilderCatalog)
    const scope = resolveCharacterBuilderDraftScope(context, userId)
    expect(scope).not.toBeNull()

    const storageKey = resolveCharacterBuilderDraftKey(scope!, { surface: 'dashboard' })
    const store = getCharacterBuilderStore(storageKey, scope!)
    const fighterId =
      populatedBuilderCatalog.classes.find((entry) => entry.slug === 'fighter')?.id ??
      populatedBuilderCatalog.classes[0]!.id
    const championId =
      populatedBuilderCatalog.subclasses?.find(
        (entry) => entry.slug === 'champion' && entry.classId === fighterId,
      )?.id ?? populatedBuilderCatalog.subclasses![0]!.id
    const seed = {
      ...createEmptyCharacterBuilderDraft(),
      currentStepId: 'class' as const,
      class: { classId: fighterId, level: 3 as const },
    }

    const queryClient = makeTestQueryClient()
    queryClient.setQueryData(sessionQueryKey, makeAuthMe(makeSessionUser({ id: userId })))

    const { result } = renderHook(
      () =>
        useBuilderSession({
          context,
          catalogIndex,
          seed,
          onSubmit: async () => {},
          onSubmitError: () => {},
        }),
      { wrapper: createStrictSessionWrapper(queryClient) },
    )

    await waitFor(() => {
      expect(result.current.phase).toBe('editing')
    })

    const subclassResult = result.current.actions.applyGraphChange({
      type: 'setSubclass',
      subclassId: championId,
    })
    expect(subclassResult.kind).toBe('committed')
    expect(store.getState().draft.class.subclassId).toBe(championId)

    const effectiveSteps = resolveEffectiveBuilderSteps(context, store.getState().draft)
    const advance = result.current.actions.requestAdvance({
      currentStepId: 'class',
      effectiveSteps,
    })

    expect(advance?.status).toBe('advanced')
    expect(store.getState().draft.class.subclassId).toBe(championId)
    expect(store.getState().draft.currentStepId).not.toBe('class')
  })

  it('keeps heritage atomic across no-ops, dismissal, confirmation and repeat confirmation', async () => {
    const userId = 'u1'
    const elf = pickSpecies('elf')
    const catalog = { ...populatedBuilderCatalog, species: [elf, pickSpecies('dwarf')] }
    const context = createCampaignPcBuilderContextFixture({ catalog })
    const catalogIndex = indexCharacterBuildCatalog(catalog)
    const scope = resolveCharacterBuilderDraftScope(context, userId)!
    const store = getCharacterBuilderStore(
      resolveCharacterBuilderDraftKey(scope, { surface: 'dashboard' }),
      scope,
    )
    const seed = { ...createEmptyCharacterBuilderDraft(), species: { speciesId: elf.id } }
    const client = makeTestQueryClient()
    client.setQueryData(sessionQueryKey, makeAuthMe(makeSessionUser({ id: userId })))
    const { result } = renderHook(
      () =>
        useBuilderSession({
          context,
          catalogIndex,
          seed,
          onSubmit: async () => {},
          onSubmitError: () => {},
        }),
      { wrapper: createStrictSessionWrapper(client) },
    )
    await waitFor(() => expect(result.current.phase).toBe('editing'))
    const choiceSetId = contracts.heritageChoiceKey(elf.id)
    const change = (heritageId?: string) =>
      result.current.actions.applyGraphChange({ type: 'setHeritage', choiceSetId, heritageId })
    expect(change().kind).toBe('unchanged')
    expect(change('drow').kind).toBe('committed')
    const selected = store.getState().draft
    expect(selected.choiceSelections[choiceSetId]).toEqual(['drow'])
    expect(selected.species.heritageId).toBe('drow')
    expect(change('drow').kind).toBe('unchanged')
    expect(store.getState().draft).toBe(selected)
    const replace = () =>
      result.current.actions.applyGraphChange({
        type: 'setSpecies',
        speciesId: catalog.species[1]!.id,
      })
    expect(replace().kind).toBe('proposal')
    result.current.actions.dismissGraphProposal()
    expect(store.getState().draft).toBe(selected)
    expect(replace().kind).toBe('proposal')
    expect(result.current.actions.confirmGraphProposal().kind).toBe('committed')
    expect(result.current.actions.confirmGraphProposal().kind).toBe('stale')
    expect(store.getState().draft.choiceSelections[choiceSetId]).toBeUndefined()
    expect(store.getState().draft.species.heritageId).toBeUndefined()
  })

  it('holds graph proposals until confirm or dismiss', async () => {
    const userId = 'u1'
    const context = createCampaignPcBuilderContextFixture({ catalog: populatedBuilderCatalog })
    const catalogIndex = indexCharacterBuildCatalog(populatedBuilderCatalog)
    const scope = resolveCharacterBuilderDraftScope(context, userId)
    expect(scope).not.toBeNull()

    const storageKey = resolveCharacterBuilderDraftKey(scope!, { surface: 'dashboard' })
    const store = getCharacterBuilderStore(storageKey, scope!)
    const fighterId =
      populatedBuilderCatalog.classes.find((entry) => entry.slug === 'fighter')?.id ??
      populatedBuilderCatalog.classes[0]!.id
    const seed = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: fighterId, level: 3 as const, subclassId: 'srd-cc-5.2.1:champion' },
    }

    const queryClient = makeTestQueryClient()
    queryClient.setQueryData(sessionQueryKey, makeAuthMe(makeSessionUser({ id: userId })))

    const { result } = renderHook(
      () =>
        useBuilderSession({
          context,
          catalogIndex,
          seed,
          onSubmit: async () => {},
          onSubmitError: () => {},
        }),
      { wrapper: createStrictSessionWrapper(queryClient) },
    )

    await waitFor(() => {
      expect(result.current.phase).toBe('editing')
    })

    const draftBefore = store.getState().draft
    const proposalResult = result.current.actions.applyGraphChange({ type: 'setLevel', level: 2 })
    expect(proposalResult.kind).toBe('proposal')

    await waitFor(() => {
      expect(result.current.proposal).not.toBeNull()
    })
    expect(store.getState().draft).toBe(draftBefore)

    result.current.actions.dismissGraphProposal()
    await waitFor(() => {
      expect(result.current.proposal).toBeNull()
    })
    expect(store.getState().draft).toBe(draftBefore)

    result.current.actions.applyGraphChange({ type: 'setLevel', level: 2 })
    await waitFor(() => {
      expect(result.current.proposal).not.toBeNull()
    })
    result.current.actions.confirmGraphProposal()
    await waitFor(() => {
      expect(result.current.proposal).toBeNull()
      expect(store.getState().draft.class.level).toBe(2)
      expect(store.getState().draft.class.subclassId).toBeUndefined()
    })
  })

  it('surfaces reconciliation_failed feedback without mutating draft', async () => {
    const userId = 'u1'
    const context = createCampaignPcBuilderContextFixture({ catalog: populatedBuilderCatalog })
    const catalogIndex = indexCharacterBuildCatalog(populatedBuilderCatalog)
    const scope = resolveCharacterBuilderDraftScope(context, userId)
    expect(scope).not.toBeNull()

    const storageKey = resolveCharacterBuilderDraftKey(scope!, { surface: 'dashboard' })
    const store = getCharacterBuilderStore(storageKey, scope!)
    const classId = populatedBuilderCatalog.classes[0]!.id
    const seed = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId, level: 1 as const },
    }

    const queryClient = makeTestQueryClient()
    queryClient.setQueryData(sessionQueryKey, makeAuthMe(makeSessionUser({ id: userId })))

    const applyGraphChangeSpy = vi
      .spyOn(contracts, 'applyBuilderGraphChange')
      .mockImplementation((draft) => ({
        status: 'reconciliation_failed' as const,
        draft,
      }))

    const { result } = renderHook(
      () =>
        useBuilderSession({
          context,
          catalogIndex,
          seed,
          onSubmit: async () => {},
          onSubmitError: () => {},
        }),
      { wrapper: createStrictSessionWrapper(queryClient) },
    )

    await waitFor(() => {
      expect(result.current.phase).toBe('editing')
    })

    const draftBefore = store.getState().draft
    result.current.actions.applyGraphChange({ type: 'setClass', classId: 'srd-cc-5.2.1:wizard' })

    await waitFor(() => {
      expect(result.current.graphChangeFeedback).toEqual({ kind: 'reconciliation_failed' })
    })
    expect(store.getState().draft).toBe(draftBefore)

    result.current.actions.dismissGraphChangeFeedback()
    await waitFor(() => {
      expect(result.current.graphChangeFeedback).toBeNull()
    })

    applyGraphChangeSpy.mockRestore()
  })
})
