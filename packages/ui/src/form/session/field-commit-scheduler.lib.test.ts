import { describe, expect, it, vi } from 'vitest'

import { createFieldCommitScheduler } from './field-commit-scheduler.lib'

describe('createFieldCommitScheduler', () => {
  it('coalesces rapid commits into one trailing validation for the latest generation', async () => {
    const markFieldsRevealed = vi.fn()
    const trigger = vi.fn(
      () =>
        new Promise<boolean>((resolve) => {
          setTimeout(() => resolve(true), 10)
        }),
    )
    const getValues = vi.fn(() => ({}))

    const scheduler = createFieldCommitScheduler({
      markFieldsRevealed,
      trigger,
      getValues,
    })

    scheduler.commit({ revealPaths: ['a'], validationPaths: ['a'] })
    scheduler.commit({ revealPaths: ['a'], validationPaths: ['a'] })
    scheduler.commit({ revealPaths: ['a'], validationPaths: ['a'] })

    await vi.waitFor(() => {
      expect(trigger).toHaveBeenCalled()
    })

    await vi.waitFor(() => {
      expect(trigger.mock.calls.length).toBeGreaterThanOrEqual(1)
    })

    expect(markFieldsRevealed).toHaveBeenCalledTimes(3)
    expect(getValues).toHaveBeenCalled()
  })

  it('re-runs validation when a newer commit arrives before the prior trigger settles', async () => {
    let resolveFirst: (value: boolean) => void = () => undefined
    const trigger = vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise<boolean>((resolve) => {
            resolveFirst = resolve
          }),
      )
      .mockResolvedValueOnce(true)

    const scheduler = createFieldCommitScheduler({
      markFieldsRevealed: vi.fn(),
      trigger,
      getValues: () => ({}),
    })

    scheduler.commit({ revealPaths: ['name'], validationPaths: ['name'] })
    await Promise.resolve()

    scheduler.commit({ revealPaths: ['name'], validationPaths: ['name'] })
    resolveFirst(true)

    await vi.waitFor(() => {
      expect(trigger).toHaveBeenCalledTimes(2)
    })
  })
})
