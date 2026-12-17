/**
 * @vitest-environment jsdom
 */
import * as React from 'react'
import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { FormProvider, useController, useForm } from 'react-hook-form'
import { z } from 'zod'

import { FormUiProvider, useFormUiContext } from '../context/form-ui.context'
import { makeResolver } from '../config/form-resolver'
import type { FormItem } from '../field-config'
import { isPathRevealed } from '../errors/resolve-field-error-presentation.lib'
import { FieldCommitSchedulerProvider } from './field-commit-scheduler.context'
import { useProgressiveFieldBinding } from './use-progressive-field-binding.client'

const schema = z.object({ name: z.string().min(1, 'Name is required') })
const fields: FormItem[] = [{ type: 'text', name: 'name', label: 'Name', required: true }]

function TestProviders({ children }: { children: React.ReactNode }) {
  const form = useForm({
    resolver: makeResolver(schema, fields),
    defaultValues: { name: '' },
    mode: 'onSubmit',
  })
  return (
    <FormProvider {...form}>
      <FormUiProvider fields={fields}>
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
        const renderConfig = fields[0]!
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
})
