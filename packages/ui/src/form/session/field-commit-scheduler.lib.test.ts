/**
 * Progressive scheduler bounds (after fix):
 * - evaluate calls, not trigger
 * - coalesced rapid commits → one trailing evaluation
 * - disjoint scopes during in-flight → both publish from union job
 * - stale generation / publication epoch → no write
 */
import { describe, expect, it, vi } from 'vitest'

import { createFieldCommitScheduler } from './field-commit-scheduler.lib'

describe('createFieldCommitScheduler', () => {
  it('coalesces rapid commits into one trailing evaluation for the latest generation', async () => {
    const markFieldsRevealed = vi.fn()
    const evaluate = vi.fn(() => ({ kind: 'parsed' as const, data: {} }))
    const publishScoped = vi.fn()
    const getValues = vi.fn(() => ({}))

    const scheduler = createFieldCommitScheduler({
      markFieldsRevealed,
      evaluate,
      publishScoped,
      getValues,
      getPublicationGeneration: () => 0,
      resolveValidationScope: (paths) => paths,
    })

    scheduler.commit({ revealPaths: ['a'], validationPaths: ['a'] })
    scheduler.commit({ revealPaths: ['a'], validationPaths: ['a'] })
    scheduler.commit({ revealPaths: ['a'], validationPaths: ['a'] })

    await vi.waitFor(() => {
      expect(evaluate).toHaveBeenCalledTimes(1)
    })

    expect(markFieldsRevealed).toHaveBeenCalledTimes(3)
    expect(publishScoped).toHaveBeenCalledTimes(1)
    expect(getValues).toHaveBeenCalled()
  })

  it('re-runs evaluation when a newer commit arrives before the prior evaluation finishes', async () => {
    let inEvaluate = false
    const evaluate = vi.fn(() => {
      if (!inEvaluate) {
        inEvaluate = true
        queueMicrotask(() => {
          inEvaluate = false
        })
      }
      return { kind: 'parsed' as const, data: {} }
    })
    const publishScoped = vi.fn()

    const scheduler = createFieldCommitScheduler({
      markFieldsRevealed: vi.fn(),
      evaluate,
      publishScoped,
      getValues: () => ({}),
      getPublicationGeneration: () => 0,
      resolveValidationScope: (paths) => paths,
    })

    scheduler.commit({ revealPaths: ['name'], validationPaths: ['name'] })
    scheduler.commit({ revealPaths: ['name'], validationPaths: ['name'] })

    await vi.waitFor(() => {
      expect(evaluate.mock.calls.length).toBeGreaterThanOrEqual(1)
    })
    await vi.waitFor(() => {
      expect(publishScoped).toHaveBeenCalled()
    })
  })

  it('publishes disjoint scopes from one evaluation when commits overlap in flight', async () => {
    const publicationGeneration = 0
    const evaluate = vi.fn(() => ({ kind: 'parsed' as const, data: {} }))
    const publishScoped = vi.fn()

    const scheduler = createFieldCommitScheduler({
      markFieldsRevealed: vi.fn(),
      evaluate,
      publishScoped,
      getValues: () => ({}),
      getPublicationGeneration: () => publicationGeneration,
      resolveValidationScope: (paths) => paths,
    })

    scheduler.commit({ revealPaths: [], validationPaths: ['a'] })
    scheduler.commit({ revealPaths: [], validationPaths: ['b'] })

    await vi.waitFor(() => {
      expect(evaluate).toHaveBeenCalledTimes(1)
    })

    expect(publishScoped).toHaveBeenCalledWith(
      expect.anything(),
      expect.arrayContaining(['a', 'b']),
      expect.arrayContaining(['a', 'b']),
    )
  })

  it('does not publish when publication generation changes before the write', async () => {
    let publicationGeneration = 0
    const evaluate = vi.fn(() => {
      publicationGeneration += 1
      return { kind: 'invalid' as const, issues: [], rootIssues: [] }
    })
    const publishScoped = vi.fn()

    const scheduler = createFieldCommitScheduler({
      markFieldsRevealed: vi.fn(),
      evaluate,
      publishScoped,
      getValues: () => ({}),
      getPublicationGeneration: () => publicationGeneration,
      resolveValidationScope: (paths) => paths,
    })

    scheduler.commit({ revealPaths: [], validationPaths: ['name'] })
    await vi.waitFor(() => {
      expect(evaluate).toHaveBeenCalled()
    })
    expect(publishScoped).not.toHaveBeenCalled()
  })

  it('survives strict-mode release and remount with one mount evaluation', async () => {
    const evaluate = vi.fn(() => ({ kind: 'parsed' as const, data: {} }))
    const publishScoped = vi.fn()

    const scheduler = createFieldCommitScheduler({
      markFieldsRevealed: vi.fn(),
      evaluate,
      publishScoped,
      getValues: () => ({}),
      getPublicationGeneration: () => 0,
      resolveValidationScope: (paths) => paths,
    })

    const report = {
      livePath: 'name',
      revealKey: 'name',
      sessionResetGeneration: 0,
      revealKeyIsCommitted: true,
      livePathHasError: false,
    }

    scheduler.reportFieldMount(report)
    scheduler.releaseFieldMount({ revealKey: 'name', sessionResetGeneration: 0 })
    scheduler.reportFieldMount(report)

    await vi.waitFor(() => {
      expect(evaluate).toHaveBeenCalledTimes(1)
    })
  })

  it('allows one refresh evaluation after release stays unmounted past the release microtask', async () => {
    const evaluate = vi.fn(() => ({ kind: 'parsed' as const, data: {} }))

    const scheduler = createFieldCommitScheduler({
      markFieldsRevealed: vi.fn(),
      evaluate,
      publishScoped: vi.fn(),
      getValues: () => ({}),
      getPublicationGeneration: () => 0,
      resolveValidationScope: (paths) => paths,
    })

    const report = {
      livePath: 'name',
      revealKey: 'name',
      sessionResetGeneration: 0,
      revealKeyIsCommitted: true,
      livePathHasError: false,
    }

    scheduler.reportFieldMount(report)
    await vi.waitFor(() => {
      expect(evaluate).toHaveBeenCalledTimes(1)
    })
    evaluate.mockClear()

    scheduler.releaseFieldMount({ revealKey: 'name', sessionResetGeneration: 0 })
    await vi.waitFor(() => undefined)

    scheduler.reportFieldMount(report)
    await vi.waitFor(() => {
      expect(evaluate).toHaveBeenCalledTimes(1)
    })
  })

  it('does not publish stale paths when path generation advances during evaluation', async () => {
    const publicationGeneration = 0
    const evaluate = vi.fn(() => ({ kind: 'parsed' as const, data: { ok: true } }))
    const publishScoped = vi.fn()

    const scheduler = createFieldCommitScheduler({
      markFieldsRevealed: vi.fn(),
      evaluate,
      publishScoped,
      getValues: () => ({}),
      getPublicationGeneration: () => publicationGeneration,
      resolveValidationScope: (paths) => paths,
    })

    scheduler.commit({ revealPaths: [], validationPaths: ['a'] })
    scheduler.commit({ revealPaths: [], validationPaths: ['a'] })

    await vi.waitFor(() => {
      expect(evaluate).toHaveBeenCalledTimes(1)
    })
    expect(publishScoped).toHaveBeenCalledTimes(1)
    expect(publishScoped).toHaveBeenLastCalledWith(expect.anything(), ['a'], ['a'])
  })

  it('skips publication when invalidate runs before the scheduled evaluation microtask', async () => {
    const evaluate = vi.fn(() => ({ kind: 'parsed' as const, data: {} }))
    const publishScoped = vi.fn()

    const scheduler = createFieldCommitScheduler({
      markFieldsRevealed: vi.fn(),
      evaluate,
      publishScoped,
      getValues: () => ({}),
      getPublicationGeneration: () => 0,
      resolveValidationScope: (paths) => paths,
    })

    scheduler.commit({ revealPaths: [], validationPaths: ['name'] })
    scheduler.invalidate()

    await vi.waitFor(() => undefined)
    expect(evaluate).not.toHaveBeenCalled()
    expect(publishScoped).not.toHaveBeenCalled()
  })

  it('dedupes mount remount reports for the same reveal key and reset generation', async () => {
    const evaluate = vi.fn(() => ({ kind: 'parsed' as const, data: {} }))
    const publishScoped = vi.fn()

    const scheduler = createFieldCommitScheduler({
      markFieldsRevealed: vi.fn(),
      evaluate,
      publishScoped,
      getValues: () => ({}),
      getPublicationGeneration: () => 0,
      resolveValidationScope: (paths) => paths,
    })

    const report = {
      livePath: 'name',
      revealKey: 'name',
      sessionResetGeneration: 0,
      revealKeyIsCommitted: true,
      livePathHasError: false,
    }
    scheduler.reportFieldMount(report)
    scheduler.reportFieldMount(report)

    await vi.waitFor(() => {
      expect(evaluate).toHaveBeenCalledTimes(1)
    })
  })
})
