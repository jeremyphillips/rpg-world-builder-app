/**
 * @vitest-environment jsdom
 */
import * as React from 'react'
import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { FormProvider, useForm, useFormContext } from 'react-hook-form'
import { z } from 'zod'

import { FormUiProvider, useFormUiContext } from '../context/form-ui.context'
import { makeResolver } from '../config/form-resolver'
import { createMemoizedFormEvaluator } from '../lifecycle/memoized-form-evaluator.lib'
import type { FormItem } from '../field-config'
import { isPathRevealed } from '../errors/resolve-field-error-presentation.lib'
import {
  FieldCommitSchedulerProvider,
  useFieldCommitScheduler,
} from './field-commit-scheduler.context'

const schema = z.object({ name: z.string().min(1, 'Name is required') })
const fields: FormItem[] = [{ type: 'text', name: 'name', label: 'Name', required: true }]

function TestProviders({ children }: { children: React.ReactNode }) {
  const form = useForm({
    resolver: makeResolver(schema, fields),
    defaultValues: { name: '' },
    mode: 'onSubmit',
  })
  const evaluateFormProgressive = React.useMemo(
    () => createMemoizedFormEvaluator(schema, fields),
    [],
  )
  return (
    <FormProvider {...form}>
      <FormUiProvider fields={fields} evaluateFormProgressive={evaluateFormProgressive}>
        <FieldCommitSchedulerProvider>{children}</FieldCommitSchedulerProvider>
      </FormUiProvider>
    </FormProvider>
  )
}

describe('field commit scheduler integration', () => {
  it('marks paths revealed and triggers validation through the scheduler', async () => {
    const { result } = renderHook(
      () => ({
        scheduler: useFieldCommitScheduler(),
        ui: useFormUiContext(),
        form: useFormContext(),
      }),
      { wrapper: TestProviders },
    )

    act(() => {
      result.current.scheduler.commitField({
        revealPaths: ['name'],
        validationPaths: ['name'],
      })
    })

    await waitFor(() => {
      expect(isPathRevealed('name', result.current.ui.validationSessionRevealedPaths)).toBe(true)
    })

    await waitFor(() => {
      expect(result.current.form.getFieldState('name').error?.message).toBe('Name is required')
    })
  })
})
