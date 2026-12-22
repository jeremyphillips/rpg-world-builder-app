/**
 * @vitest-environment jsdom
 */
import * as React from 'react'
import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { FormProvider, useController, useForm } from 'react-hook-form'
import { z } from 'zod'

import { FormUiProvider, useFormUiContext } from '../context/form-ui.context'
import { makeResolver } from '../config/form-resolver'
import { createMemoizedFormEvaluator } from '../lifecycle/memoized-form-evaluator.lib'
import type { FieldConfig, FormItem } from '../field-config'
import { isPathRevealed } from '../errors/resolve-field-error-presentation.lib'
import { FieldCommitSchedulerProvider } from './field-commit-scheduler.context'
import { useProgressiveFieldBinding } from './use-progressive-field-binding.client'

const schema = z.object({ name: z.string().min(1, 'Name is required') })
const fields: FormItem[] = [{ type: 'text', name: 'name', label: 'Name', required: true }]

function TestProviders({
  children,
  evaluateFormProgressive: evaluateOverride,
  fields: fieldsOverride,
}: {
  children: React.ReactNode
  evaluateFormProgressive?: ReturnType<typeof createMemoizedFormEvaluator>
  fields?: FormItem[]
}) {
  const resolvedFields = fieldsOverride ?? fields
  const form = useForm({
    resolver: makeResolver(schema, resolvedFields),
    defaultValues: { name: '' },
    mode: 'onSubmit',
  })
  const evaluateFormProgressive = React.useMemo(
    () => evaluateOverride ?? createMemoizedFormEvaluator(schema, resolvedFields),
    [evaluateOverride, resolvedFields],
  )
  return (
    <FormProvider {...form}>
      <FormUiProvider fields={resolvedFields} evaluateFormProgressive={evaluateFormProgressive}>
        <FieldCommitSchedulerProvider>{children}</FieldCommitSchedulerProvider>
      </FormUiProvider>
    </FormProvider>
  )
}

describe('useProgressiveFieldBinding', () => {
  it('reveals and validates on blur for blur-phase fields', async () => {
    const { result } = renderHook(
      () => {
        const { field } = useController({ name: 'name' })
        const renderConfig = fields[0] as FieldConfig
        const bound = useProgressiveFieldBinding({
          field,
          renderConfig,
          fullName: 'name',
          boundPaths: ['name'],
          commitPhase: 'blur',
        })
        const ui = useFormUiContext()
        return { bound, ui }
      },
      { wrapper: TestProviders },
    )

    await act(async () => {
      result.current.bound.onBlur()
      await Promise.resolve()
    })

    expect(isPathRevealed('name', result.current.ui.validationSessionRevealedPaths)).toBe(true)
  })

  it('runs one mount evaluation under StrictMode for an already-revealed field', async () => {
    const evaluateFormProgressive = vi.fn((values: unknown) =>
      createMemoizedFormEvaluator(schema, fields)(values),
    )

    function RevealedOnce({ children }: { children: React.ReactNode }) {
      const { markFieldsRevealed } = useFormUiContext()
      const marked = React.useRef(false)
      React.useLayoutEffect(() => {
        if (marked.current) return
        marked.current = true
        markFieldsRevealed(['name'])
      }, [markFieldsRevealed])
      return children
    }

    function StrictRevealedWrapper({ children }: { children: React.ReactNode }) {
      return (
        <React.StrictMode>
          <TestProviders evaluateFormProgressive={evaluateFormProgressive}>
            <RevealedOnce>{children}</RevealedOnce>
          </TestProviders>
        </React.StrictMode>
      )
    }

    renderHook(
      () => {
        const { field } = useController({ name: 'name' })
        return useProgressiveFieldBinding({
          field,
          renderConfig: fields[0] as FieldConfig,
          fullName: 'name',
          boundPaths: ['name'],
          commitPhase: 'blur',
        })
      },
      { wrapper: StrictRevealedWrapper },
    )

    await waitFor(() => {
      expect(evaluateFormProgressive).toHaveBeenCalledTimes(1)
    })
  })

  it('does not re-enqueue mount validation when the fields array reference changes', async () => {
    const evaluateFormProgressive = vi.fn((values: unknown) =>
      createMemoizedFormEvaluator(schema, fields)(values),
    )

    function RevealedOnce({ children }: { children: React.ReactNode }) {
      const { markFieldsRevealed } = useFormUiContext()
      const marked = React.useRef(false)
      React.useLayoutEffect(() => {
        if (marked.current) return
        marked.current = true
        markFieldsRevealed(['name'])
      }, [markFieldsRevealed])
      return children
    }

    const initialFieldsSnapshot = fields.map((item) => ({ ...item }))
    const updatedFieldsSnapshot = fields.map((item) => ({ ...item }))

    function VariableFieldsProviders({ children }: { children: React.ReactNode }) {
      const [useUpdatedFields, setUseUpdatedFields] = React.useState(false)
      if (!useUpdatedFields) {
        setUseUpdatedFields(true)
      }
      const fieldsProp = useUpdatedFields ? updatedFieldsSnapshot : initialFieldsSnapshot
      return (
        <TestProviders evaluateFormProgressive={evaluateFormProgressive} fields={fieldsProp}>
          <RevealedOnce>{children}</RevealedOnce>
        </TestProviders>
      )
    }

    renderHook(
      () => {
        const { field } = useController({ name: 'name' })
        return useProgressiveFieldBinding({
          field,
          renderConfig: fields[0] as FieldConfig,
          fullName: 'name',
          boundPaths: ['name'],
          commitPhase: 'blur',
        })
      },
      { wrapper: VariableFieldsProviders },
    )

    await waitFor(() => {
      expect(evaluateFormProgressive).toHaveBeenCalledTimes(1)
    })
    evaluateFormProgressive.mockClear()

    await act(async () => {
      await Promise.resolve()
      await Promise.resolve()
    })

    expect(evaluateFormProgressive).not.toHaveBeenCalled()
  })
})
