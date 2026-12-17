import { render, renderHook, fireEvent } from '@testing-library/react'
import { FormProvider, useForm, type Control, type FieldValues } from 'react-hook-form'
import { describe, expect, it } from 'vitest'
import { z } from 'zod'

import type { FormItem } from '../field-config'
import { Form } from './form.client'
import {
  FormSessionBaselineProvider,
  getFormSessionBaseline,
  registerFormSessionBaseline,
  useFormBodyUnsaved,
  useSchemaFormBaseline,
} from '../session/form-session-baseline.client'

const fields: FormItem[] = [{ type: 'text', name: 'name', label: 'Name' }]
const schema = z.object({ name: z.string() })

function createSessionWrapper(defaultValues: { name: string }) {
  return function Wrapper({ children }: { children: React.ReactNode }) {
    const form = useForm<{ name: string }>({ defaultValues })
    const session = useSchemaFormBaseline(form, defaultValues, fields)
    return (
      <FormProvider {...form}>
        <FormSessionBaselineProvider value={session}>{children}</FormSessionBaselineProvider>
      </FormProvider>
    )
  }
}

describe('useFormBodyUnsaved', () => {
  it('is false when values match the session baseline', () => {
    const { result } = renderHook(() => useFormBodyUnsaved(), {
      wrapper: createSessionWrapper({ name: 'baseline' }),
    })
    expect(result.current).toBe(false)
  })

  it('becomes true after a user edit', async () => {
    function Probe() {
      const dirty = useFormBodyUnsaved()
      return <output data-dirty={String(dirty)} />
    }

    function Harness() {
      const form = useForm<{ name: string }>({ defaultValues: { name: 'baseline' } })
      const session = useSchemaFormBaseline(form, { name: 'baseline' }, fields)
      return (
        <FormProvider {...form}>
          <FormSessionBaselineProvider value={session}>
            <Probe />
            <button type="button" onClick={() => form.setValue('name', 'edited')}>
              Edit
            </button>
          </FormSessionBaselineProvider>
        </FormProvider>
      )
    }

    const view = render(<Harness />)
    expect(view.container.querySelector('output')?.getAttribute('data-dirty')).toBe('false')
    fireEvent.click(view.getByRole('button', { name: 'Edit' }))
    expect(view.container.querySelector('output')?.getAttribute('data-dirty')).toBe('true')
  })
})

describe('registerFormSessionBaseline', () => {
  it('stores cloned baseline and advances generation on reset(next)', () => {
    const { result } = renderHook(
      () => {
        const form = useForm<{ name: string }>({ defaultValues: { name: 'old' } })
        registerFormSessionBaseline(form, { name: 'old' }, fields)
        return form
      },
      { wrapper: ({ children }) => <>{children}</> },
    )

    result.current.reset({ name: 'saved' })

    const session = getFormSessionBaseline(
      result.current.control as unknown as Control<FieldValues>,
    )
    expect(session?.baseline).toEqual({ name: 'saved' })
    expect(session?.generation).toBe(1)
  })
})

describe('Form', () => {
  it('registers session baseline on mount', () => {
    let captured: ReturnType<typeof getFormSessionBaseline> | undefined
    render(
      <Form
        schema={schema}
        fields={fields}
        defaultValues={{ name: 'seed' }}
        onSubmit={() => undefined}
        footer={(form) => {
          captured = getFormSessionBaseline(form.control as unknown as Control<FieldValues>)
          return null
        }}
      />,
    )
    expect(captured?.baseline).toEqual({ name: 'seed' })
  })
})
