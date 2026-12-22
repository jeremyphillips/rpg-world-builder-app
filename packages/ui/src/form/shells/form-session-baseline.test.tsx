import { useEffect } from 'react'
import { render, renderHook, fireEvent, act, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FormProvider, useForm, type Control, type FieldValues } from 'react-hook-form'
import { describe, expect, it, vi } from 'vitest'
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
      useEffect(() => {
        const onBeforeUnload = (event: BeforeUnloadEvent) => {
          if (dirty) event.preventDefault()
        }
        window.addEventListener('beforeunload', onBeforeUnload)
        return () => window.removeEventListener('beforeunload', onBeforeUnload)
      }, [dirty])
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

  it('returns false after reset(saved) when saved matches live watched values', () => {
    function Probe() {
      return <output data-dirty={String(useFormBodyUnsaved())} />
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
            <button type="button" onClick={() => form.reset({ name: 'edited' })}>
              Save
            </button>
          </FormSessionBaselineProvider>
        </FormProvider>
      )
    }

    const view = render(<Harness />)
    fireEvent.click(view.getByRole('button', { name: 'Edit' }))
    expect(view.container.querySelector('output')?.getAttribute('data-dirty')).toBe('true')

    fireEvent.click(view.getByRole('button', { name: 'Save' }))
    expect(view.container.querySelector('output')?.getAttribute('data-dirty')).toBe('false')
  })

  it('keeps an edit made after reset dirty when the reset settles', async () => {
    const { result } = renderHook(() => useForm({ defaultValues: { name: 'original' } }))
    const form = result.current
    registerFormSessionBaseline(form, { name: 'original' })

    await act(async () => {
      form.reset({ name: 'saved' })
      form.setValue('name', 'new edit', { shouldDirty: true })
      await Promise.resolve()
      await Promise.resolve()
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
    })

    expect(getFormSessionBaseline(form.control)?.baseline).toEqual({ name: 'saved' })
    expect(form.getValues()).toEqual({ name: 'new edit' })
  })

  it('stays unsaved after a failed save that does not reset', () => {
    function Probe() {
      return <output data-dirty={String(useFormBodyUnsaved())} />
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
    fireEvent.click(view.getByRole('button', { name: 'Edit' }))
    expect(view.container.querySelector('output')?.getAttribute('data-dirty')).toBe('true')
  })

  it('returns false after discard reset()', () => {
    function Probe() {
      return <output data-dirty={String(useFormBodyUnsaved())} />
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
            <button type="button" onClick={() => form.reset()}>
              Discard
            </button>
          </FormSessionBaselineProvider>
        </FormProvider>
      )
    }

    const view = render(<Harness />)
    fireEvent.click(view.getByRole('button', { name: 'Edit' }))
    expect(view.container.querySelector('output')?.getAttribute('data-dirty')).toBe('true')
    fireEvent.click(view.getByRole('button', { name: 'Discard' }))
    expect(view.container.querySelector('output')?.getAttribute('data-dirty')).toBe('false')
  })
})

describe('establishLateBaseline', () => {
  it('only adopts empty child arrays on saved rows', () => {
    const { result } = renderHook(() => {
      const defaults = { rows: [{ name: 'saved' }] }
      const form = useForm<FieldValues>({ defaultValues: defaults })
      return { form, session: useSchemaFormBaseline(form, defaults) }
    })
    act(() => {
      result.current.form.setValue('rows.1', { name: 'new', items: [] })
      expect(result.current.session.establishLateBaseline('rows.1.items', [])).toBe(false)
      expect(result.current.session.establishLateBaseline('rows.0.items', [])).toBe(true)
    })
    expect(getFormSessionBaseline(result.current.form.control)?.baseline).toEqual({
      rows: [{ name: 'saved', items: [] }],
    })
  })

  it('absorbs missing paths once per generation and skips touched or changed paths', () => {
    const holder: {
      form?: ReturnType<typeof useForm<{ notes?: string; other?: string }>>
      session?: ReturnType<typeof useSchemaFormBaseline<{ notes?: string; other?: string }>>
    } = {}

    function Wrapper({ children }: { children: React.ReactNode }) {
      const form = useForm<{ notes?: string; other?: string }>({ defaultValues: {} })
      const session = useSchemaFormBaseline(form, {})
      holder.form = form
      holder.session = session
      return (
        <FormProvider {...form}>
          <FormSessionBaselineProvider value={session}>{children}</FormSessionBaselineProvider>
        </FormProvider>
      )
    }

    renderHook(() => null, { wrapper: Wrapper })

    act(() => {
      expect(holder.session!.establishLateBaseline('notes', '')).toBe(true)
      expect(holder.session!.establishLateBaseline('notes', '')).toBe(false)
    })

    act(() => {
      holder.form!.setValue('notes', 'user', { shouldTouch: true })
    })
    expect(holder.session!.establishLateBaseline('notes', '')).toBe(false)

    act(() => {
      holder.form!.setValue('other', 'live', { shouldTouch: false })
    })
    expect(holder.session!.establishLateBaseline('other', 'baseline')).toBe(false)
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

describe('form.reset baseline semantics', () => {
  it('replaces baseline from reset callback values', () => {
    let captured: ReturnType<typeof getFormSessionBaseline> | undefined

    function Probe() {
      return <output data-dirty={String(useFormBodyUnsaved())} />
    }

    function Harness() {
      const form = useForm<{ name: string; note: string }>({
        defaultValues: { name: 'baseline', note: 'a' },
      })
      const session = useSchemaFormBaseline(form, { name: 'baseline', note: 'a' }, fields)
      captured = getFormSessionBaseline(form.control as unknown as Control<FieldValues>)
      return (
        <FormProvider {...form}>
          <FormSessionBaselineProvider value={session}>
            <Probe />
            <button
              type="button"
              onClick={() => {
                form.setValue('name', 'edited')
                form.reset((current) => ({ ...current, name: 'saved' }))
              }}
            >
              Save
            </button>
          </FormSessionBaselineProvider>
        </FormProvider>
      )
    }

    const view = render(<Harness />)
    fireEvent.click(view.getByRole('button', { name: 'Save' }))
    expect(captured?.baseline).toEqual({ name: 'saved', note: 'a' })
    expect(view.container.querySelector('output')?.getAttribute('data-dirty')).toBe('false')
  })

  it('advances baseline after pathless reset()', () => {
    let captured: ReturnType<typeof getFormSessionBaseline> | undefined

    function Probe() {
      return <output data-dirty={String(useFormBodyUnsaved())} />
    }

    function Harness() {
      const form = useForm<{ name: string; notes?: string }>({
        defaultValues: { name: 'baseline', notes: '' },
      })
      const session = useSchemaFormBaseline(form, { name: 'baseline' }, fields)
      captured = getFormSessionBaseline(form.control as unknown as Control<FieldValues>)
      return (
        <FormProvider {...form}>
          <FormSessionBaselineProvider value={session}>
            <Probe />
            <button type="button" onClick={() => form.setValue('name', 'edited')}>
              Edit
            </button>
            <button type="button" onClick={() => form.reset()}>
              Discard
            </button>
          </FormSessionBaselineProvider>
        </FormProvider>
      )
    }

    const view = render(<Harness />)
    fireEvent.click(view.getByRole('button', { name: 'Edit' }))
    fireEvent.click(view.getByRole('button', { name: 'Discard' }))
    expect(captured?.baseline).toEqual({ name: 'baseline', notes: '' })
    return waitFor(() => {
      expect(view.container.querySelector('output')?.getAttribute('data-dirty')).toBe('false')
    })
  })

  it('does not replace baseline when reset uses keepDefaultValues', () => {
    let captured: ReturnType<typeof getFormSessionBaseline> | undefined

    function Probe() {
      return <output data-dirty={String(useFormBodyUnsaved())} />
    }

    function Harness() {
      const form = useForm<{ name: string }>({ defaultValues: { name: 'baseline' } })
      const session = useSchemaFormBaseline(form, { name: 'baseline' }, fields)
      captured = getFormSessionBaseline(form.control as unknown as Control<FieldValues>)
      return (
        <FormProvider {...form}>
          <FormSessionBaselineProvider value={session}>
            <Probe />
            <button
              type="button"
              onClick={() => {
                form.setValue('name', 'edited')
                form.reset({ name: 'edited' }, { keepDefaultValues: true })
              }}
            >
              Touch reset
            </button>
          </FormSessionBaselineProvider>
        </FormProvider>
      )
    }

    const view = render(<Harness />)
    fireEvent.click(view.getByRole('button', { name: 'Touch reset' }))
    expect(captured?.baseline).toEqual({ name: 'baseline' })
    expect(view.container.querySelector('output')?.getAttribute('data-dirty')).toBe('true')
  })
})

function dispatchWindowBeforeUnload() {
  const event = new Event('beforeunload', { cancelable: true }) as BeforeUnloadEvent
  const preventDefault = vi.spyOn(event, 'preventDefault')
  window.dispatchEvent(event)
  return { preventDefault }
}

describe('late baseline with feature rows', () => {
  const featureRowFields: FormItem[] = [
    {
      kind: 'array',
      name: 'features',
      heading: { label: 'Features' },
      item: { variant: 'compact', headerVisibility: 'hidden' },
      fields: [
        { type: 'text', name: 'name', label: 'Feature name' },
        { type: 'text', name: 'description', label: 'Feature description' },
      ],
    },
  ]

  const featureRowSchema = z.object({
    features: z.array(
      z.object({
        name: z.string(),
        description: z.string().optional(),
      }),
    ),
  })

  it('keeps feature arrays clean through mount, edit, and discard reset', async () => {
    const user = userEvent.setup()
    let session: ReturnType<typeof getFormSessionBaseline> | undefined

    function Probe() {
      const dirty = useFormBodyUnsaved()
      useEffect(() => {
        const onBeforeUnload = (event: BeforeUnloadEvent) => {
          if (dirty) event.preventDefault()
        }
        window.addEventListener('beforeunload', onBeforeUnload)
        return () => window.removeEventListener('beforeunload', onBeforeUnload)
      }, [dirty])
      return <output data-dirty={String(dirty)} />
    }

    render(
      <Form
        schema={featureRowSchema}
        fields={featureRowFields}
        defaultValues={{
          features: [{ name: 'Improved Critical', description: undefined }],
        }}
        onSubmit={() => undefined}
        footer={(form) => {
          session = getFormSessionBaseline(form.control as unknown as Control<FieldValues>)
          return (
            <>
              <Probe />
              <button type="button" onClick={() => form.reset()}>
                Discard
              </button>
            </>
          )
        }}
      />,
    )

    const dirtyProbe = () => document.querySelector('[data-dirty]')

    await waitFor(() => {
      expect(screen.getByRole('textbox', { name: 'Feature description' })).toBeInTheDocument()
      const baselineFeatures = (session?.baseline as { features?: unknown[] } | undefined)?.features
      expect(Array.isArray(baselineFeatures)).toBe(true)
      expect(baselineFeatures).toHaveLength(1)
      expect(dirtyProbe()?.getAttribute('data-dirty')).toBe('false')
    })

    const { preventDefault: cleanBeforeUnload } = dispatchWindowBeforeUnload()
    expect(cleanBeforeUnload).not.toHaveBeenCalled()

    await user.type(screen.getByRole('textbox', { name: 'Feature description' }), 'Edited')
    await waitFor(() => {
      expect(dirtyProbe()?.getAttribute('data-dirty')).toBe('true')
    })
    const { preventDefault: dirtyBeforeUnload } = dispatchWindowBeforeUnload()
    expect(dirtyBeforeUnload).toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Discard' }))
    await waitFor(() => {
      expect(dirtyProbe()?.getAttribute('data-dirty')).toBe('false')
      const resetBaselineFeatures = (session?.baseline as { features?: unknown[] } | undefined)
        ?.features
      expect(Array.isArray(resetBaselineFeatures)).toBe(true)
      expect(resetBaselineFeatures).toHaveLength(1)
    })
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
