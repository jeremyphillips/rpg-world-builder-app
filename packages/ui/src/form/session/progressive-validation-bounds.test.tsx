/**
 * @vitest-environment jsdom
 *
 * Count bounds (after scheduler publication fix — same harness):
 * - evaluate: 1 per user change-commit; 0 extra on reveal-set-only updates
 * - compileFormOwnership: 1 per structural stamp (memoized), not per commit
 * - expandRevealKeysToLivePaths: 0 on scalar-only edits when reveal set + arrays unchanged
 * - form.trigger: not used by progressive publication
 */
import * as React from 'react'
import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { FormProvider, useForm, useFormContext } from 'react-hook-form'
import { z } from 'zod'

import { FormUiProvider, useFormUiContext } from '../context/form-ui.context'
import * as revealKeys from '../errors/validation-session-reveal-keys.lib'
import * as compileOwnership from '../ownership/compile-form-ownership.lib'
import {
  getMemoizedFormOwnership,
  resetMemoizedFormOwnershipCacheForTests,
} from '../ownership/memoized-form-ownership.lib'
import { useFormValidationRevealProjection } from '../hooks/use-form-validation-reveal-projection.client'
import { makeResolver } from '../config/form-resolver'
import { createMemoizedFormEvaluator } from '../lifecycle/memoized-form-evaluator.lib'
import type { FormItem } from '../field-config'
import {
  FieldCommitSchedulerProvider,
  useFieldCommitScheduler,
} from './field-commit-scheduler.context'

const schema = z.object({
  name: z.string().min(1, 'Name is required'),
  note: z.string().optional(),
})
const fields: FormItem[] = [
  { type: 'text', name: 'name', label: 'Name', required: true },
  { type: 'text', name: 'note', label: 'Note' },
]

describe('progressive validation count bounds', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('runs one evaluation per change-commit and none for reveal-only updates', async () => {
    const evaluateFormProgressive = vi.fn((values: unknown) =>
      createMemoizedFormEvaluator(schema, fields)(values),
    )

    function ProgressiveBoundsWrapper({ children }: { children: React.ReactNode }) {
      const form = useForm({
        resolver: makeResolver(schema, fields),
        defaultValues: { name: 'x', note: '' },
        mode: 'onSubmit',
      })
      return (
        <FormProvider {...form}>
          <FormUiProvider fields={fields} evaluateFormProgressive={evaluateFormProgressive}>
            <FieldCommitSchedulerProvider>{children}</FieldCommitSchedulerProvider>
          </FormUiProvider>
        </FormProvider>
      )
    }

    const { result } = renderHook(
      () => ({
        scheduler: useFieldCommitScheduler(),
        ui: useFormUiContext(),
      }),
      { wrapper: ProgressiveBoundsWrapper },
    )

    act(() => {
      result.current.scheduler.commitField({
        revealPaths: ['name'],
        validationPaths: ['name'],
      })
    })

    await waitFor(() => {
      expect(evaluateFormProgressive).toHaveBeenCalledTimes(1)
    })

    evaluateFormProgressive.mockClear()

    act(() => {
      result.current.ui.markFieldsRevealed(['name'])
    })

    expect(evaluateFormProgressive).not.toHaveBeenCalled()
  })

  it('memoizes ownership compile per structural stamp across calls', () => {
    resetMemoizedFormOwnershipCacheForTests()
    const compileSpy = vi.spyOn(compileOwnership, 'compileFormOwnership')
    compileSpy.mockClear()

    getMemoizedFormOwnership(fields)
    getMemoizedFormOwnership(fields)
    getMemoizedFormOwnership(fields)

    expect(compileSpy).toHaveBeenCalledTimes(1)
  })

  it('does not expand reveal keys on scalar-only form edits', () => {
    const expandSpy = vi.spyOn(revealKeys, 'expandRevealKeysToLivePaths')

    function TestWrapper({ children }: { children: React.ReactNode }) {
      const form = useForm({
        resolver: makeResolver(schema, fields),
        defaultValues: { name: 'a', note: 'same' },
        mode: 'onSubmit',
      })
      const evaluateFormProgressive = React.useMemo(
        () => createMemoizedFormEvaluator(schema, fields),
        [],
      )
      return (
        <FormProvider {...form}>
          <FormUiProvider fields={fields} evaluateFormProgressive={evaluateFormProgressive}>
            <FieldCommitSchedulerProvider>
              <RevealBootstrap>{children}</RevealBootstrap>
            </FieldCommitSchedulerProvider>
          </FormUiProvider>
        </FormProvider>
      )
    }

    function RevealBootstrap({ children }: { children: React.ReactNode }) {
      const { markFieldsRevealed } = useFormUiContext()
      React.useLayoutEffect(() => {
        markFieldsRevealed(['name'])
      }, [markFieldsRevealed])
      return children
    }

    const { result, rerender } = renderHook(
      () => ({
        form: useFormContext(),
        revealed: useFormValidationRevealProjection(),
      }),
      { wrapper: TestWrapper },
    )

    const callsAfterMount = expandSpy.mock.calls.length
    expect(callsAfterMount).toBeGreaterThanOrEqual(1)

    act(() => {
      result.current.form.setValue('note', 'updated', { shouldValidate: false })
    })

    rerender()

    expect(expandSpy.mock.calls.length).toBe(callsAfterMount)
    expect(result.current.revealed.has('name')).toBe(true)
  })

  it('runs one evaluation for a second change on an already revealed control', async () => {
    const evaluateFormProgressive = vi.fn((values: unknown) =>
      createMemoizedFormEvaluator(schema, fields)(values),
    )

    function ProgressiveBoundsWrapper({ children }: { children: React.ReactNode }) {
      const form = useForm({
        resolver: makeResolver(schema, fields),
        defaultValues: { name: 'filled', note: '' },
        mode: 'onSubmit',
      })
      return (
        <FormProvider {...form}>
          <FormUiProvider fields={fields} evaluateFormProgressive={evaluateFormProgressive}>
            <FieldCommitSchedulerProvider>{children}</FieldCommitSchedulerProvider>
          </FormUiProvider>
        </FormProvider>
      )
    }

    const { result } = renderHook(
      () => ({
        scheduler: useFieldCommitScheduler(),
        ui: useFormUiContext(),
        form: useFormContext(),
      }),
      { wrapper: ProgressiveBoundsWrapper },
    )

    act(() => {
      result.current.ui.markFieldsRevealed(['name'])
      result.current.scheduler.commitField({
        revealPaths: [],
        validationPaths: ['name'],
      })
    })

    await waitFor(() => {
      expect(evaluateFormProgressive).toHaveBeenCalledTimes(1)
    })
    evaluateFormProgressive.mockClear()

    act(() => {
      result.current.form.setValue('name', 'updated', { shouldValidate: false })
      result.current.scheduler.commitField({
        revealPaths: [],
        validationPaths: ['name'],
      })
    })

    await waitFor(() => {
      expect(evaluateFormProgressive).toHaveBeenCalledTimes(1)
    })
  })

  it('does not evaluate after presentation reset cancels a pending commit microtask', async () => {
    const evaluateFormProgressive = vi.fn((values: unknown) =>
      createMemoizedFormEvaluator(schema, fields)(values),
    )

    function ProgressiveBoundsWrapper({ children }: { children: React.ReactNode }) {
      const form = useForm({
        resolver: makeResolver(schema, fields),
        defaultValues: { name: '', note: '' },
        mode: 'onSubmit',
      })
      return (
        <FormProvider {...form}>
          <FormUiProvider fields={fields} evaluateFormProgressive={evaluateFormProgressive}>
            <FieldCommitSchedulerProvider>{children}</FieldCommitSchedulerProvider>
          </FormUiProvider>
        </FormProvider>
      )
    }

    const { result } = renderHook(
      () => ({
        scheduler: useFieldCommitScheduler(),
        ui: useFormUiContext(),
      }),
      { wrapper: ProgressiveBoundsWrapper },
    )

    act(() => {
      result.current.scheduler.commitField({
        revealPaths: ['name'],
        validationPaths: ['name'],
      })
      result.current.ui.resetValidationPresentation()
    })

    await act(async () => {
      await Promise.resolve()
      await Promise.resolve()
    })

    expect(evaluateFormProgressive).not.toHaveBeenCalled()
  })
})
