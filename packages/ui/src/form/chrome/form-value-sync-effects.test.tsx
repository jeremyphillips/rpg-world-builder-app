import * as React from 'react'
import { z } from 'zod'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FormProvider, useForm, type FieldValues, type UseFormReturn } from 'react-hook-form'
import { describe, expect, it, vi } from 'vitest'

import type { FormItem } from '../field-config'
import {
  FormSessionBaselineProvider,
  isFormInstanceDiverged,
  useSchemaFormBaseline,
} from '../session/form-session-baseline.client'
import { flattenPatchToLeafSetValues } from './form-value-sync-patch.lib'
import { FormValueSyncEffects } from './form-value-sync-effects.client'
import { Form as FormShell } from '../shells/form.client'

const schema = z.object({
  enabled: z.boolean(),
  items: z.array(z.object({ id: z.string() })).optional(),
})

describe('flattenPatchToLeafSetValues', () => {
  it('writes nested objects as leaf paths', () => {
    expect(
      flattenPatchToLeafSetValues({
        spellcasting: { slotProgressionId: 'full-caster', ability: 'int' },
      }),
    ).toEqual([
      { path: 'spellcasting.slotProgressionId', value: 'full-caster' },
      { path: 'spellcasting.ability', value: 'int' },
    ])
  })
})

describe('FormValueSyncEffects', () => {
  it('refreshes values between syncs in the same pass so dependent patches see prior updates', async () => {
    const user = userEvent.setup()
    const fields: FormItem[] = [
      {
        type: 'switch',
        name: 'enabled',
        label: 'Enabled',
      },
    ]

    render(
      <FormShell
        schema={schema}
        fields={fields}
        defaultValues={{ enabled: false, items: [] }}
        valueSyncs={[
          {
            dependsOn: ['enabled'],
            apply: (values, changedKeys) => {
              if (!changedKeys.includes('enabled')) return undefined
              if (!values.enabled) return { items: [] }
              return { items: [{ id: 'seed' }] }
            },
          },
          {
            dependsOn: ['items'],
            apply: (values, changedKeys) => {
              if (!changedKeys.includes('items')) return undefined
              if (!values.enabled) return undefined
              const items = values.items as { id: string }[] | undefined
              if ((items?.length ?? 0) > 0) return undefined
              return { enabled: false }
            },
          },
        ]}
        onSubmit={vi.fn()}
      />,
    )

    await user.click(screen.getByRole('switch', { name: 'Enabled' }))

    await waitFor(() => {
      expect(screen.getByRole('switch', { name: 'Enabled' })).toBeChecked()
    })
  })

  it('applies explicit clearPaths without restoring defaultValues on return', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<FieldValues> | null } = { current: null }

    function Host() {
      const form = useForm({
        defaultValues: {
          mode: 'targets',
          stash: 'retained',
        },
      })
      React.useEffect(() => {
        formRef.current = form as unknown as UseFormReturn<FieldValues>
      })

      return (
        <FormProvider {...form}>
          <FormValueSyncEffects
            valueSyncs={[
              {
                dependsOn: ['mode'],
                apply: (values, changedKeys) => {
                  if (!changedKeys.includes('mode')) return undefined
                  if (values.mode !== 'self') return undefined
                  return { patch: { stash: undefined }, clearPaths: ['stash'] }
                },
              },
            ]}
          />
          <button type="button" onClick={() => form.setValue('mode', 'self')}>
            Use self
          </button>
          <button type="button" onClick={() => form.setValue('mode', 'targets')}>
            Use targets
          </button>
        </FormProvider>
      )
    }

    render(<Host />)
    await user.click(screen.getByRole('button', { name: 'Use self' }))

    await waitFor(() => {
      expect(formRef.current?.getValues('stash')).toBeUndefined()
    })

    await user.click(screen.getByRole('button', { name: 'Use targets' }))

    await waitFor(() => {
      expect(formRef.current?.getValues('stash')).toBeUndefined()
    })
  })

  it('does not sync when a driver republishes with equal contents', async () => {
    const apply = vi.fn(() => ({ derived: 'next' }))
    const formRef: { current: UseFormReturn<FieldValues> | null } = { current: null }

    function Host() {
      const form = useForm({
        defaultValues: {
          driver: [{ id: 'a' }],
          derived: 'baseline',
        },
      })
      const session = useSchemaFormBaseline(form, {
        driver: [{ id: 'a' }],
        derived: 'baseline',
      })
      React.useEffect(() => {
        formRef.current = form as unknown as UseFormReturn<FieldValues>
      })

      return (
        <FormProvider {...form}>
          <FormSessionBaselineProvider value={session}>
            <FormValueSyncEffects valueSyncs={[{ dependsOn: ['driver'], apply }]} />
            <button
              type="button"
              onClick={() => form.setValue('driver', [{ id: 'a' }], { shouldDirty: false })}
            >
              Republish
            </button>
          </FormSessionBaselineProvider>
        </FormProvider>
      )
    }

    render(<Host />)
    apply.mockClear()
    await userEvent.setup().click(screen.getByRole('button', { name: 'Republish' }))

    await waitFor(() => {
      expect(apply).not.toHaveBeenCalled()
      expect(formRef.current?.getValues('derived')).toBe('baseline')
      expect(isFormInstanceDiverged(formRef.current!)).toBe(false)
    })
  })

  it('re-settles drivers after form.reset without spurious sync', async () => {
    const apply = vi.fn(() => ({ derived: 'patched' }))
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<FieldValues> | null } = { current: null }

    function Host() {
      const form = useForm({
        defaultValues: {
          driver: 'one',
          derived: 'baseline',
        },
      })
      const session = useSchemaFormBaseline(form, {
        driver: 'one',
        derived: 'baseline',
      })
      React.useEffect(() => {
        formRef.current = form as unknown as UseFormReturn<FieldValues>
      })

      return (
        <FormProvider {...form}>
          <FormSessionBaselineProvider value={session}>
            <FormValueSyncEffects valueSyncs={[{ dependsOn: ['driver'], apply }]} />
            <button type="button" onClick={() => form.reset({ driver: 'two', derived: 'saved' })}>
              Reset
            </button>
          </FormSessionBaselineProvider>
        </FormProvider>
      )
    }

    render(<Host />)
    apply.mockClear()
    await user.click(screen.getByRole('button', { name: 'Reset' }))

    await waitFor(() => {
      expect(apply).not.toHaveBeenCalled()
      expect(formRef.current?.getValues('derived')).toBe('saved')
    })
  })

  it('skips idempotent patch writes when live already matches', async () => {
    const derivedWrites: unknown[] = []
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<FieldValues> | null } = { current: null }

    function Host() {
      const form = useForm({
        defaultValues: {
          driver: false,
          derived: 'target',
        },
      })
      const session = useSchemaFormBaseline(form, {
        driver: false,
        derived: 'baseline',
      })
      React.useEffect(() => {
        formRef.current = form as unknown as UseFormReturn<FieldValues>
        const original = form.setValue.bind(form)
        form.setValue = ((name, value, options) => {
          if (name === 'derived') derivedWrites.push(value)
          return original(name, value, options)
        }) as typeof form.setValue
      }, [form])

      return (
        <FormProvider {...form}>
          <FormSessionBaselineProvider value={session}>
            <FormValueSyncEffects
              valueSyncs={[
                {
                  dependsOn: ['driver'],
                  apply: (values, changedKeys) => {
                    if (!changedKeys.includes('driver')) return undefined
                    if (!values.driver) return undefined
                    return { derived: 'target' }
                  },
                },
              ]}
            />
            <button
              type="button"
              onClick={() => form.setValue('derived', 'target', { shouldDirty: true })}
            >
              Preset derived
            </button>
            <button
              type="button"
              onClick={() => form.setValue('driver', true, { shouldDirty: true })}
            >
              Enable
            </button>
          </FormSessionBaselineProvider>
        </FormProvider>
      )
    }

    render(<Host />)
    await user.click(screen.getByRole('button', { name: 'Preset derived' }))
    derivedWrites.length = 0
    await user.click(screen.getByRole('button', { name: 'Enable' }))
    await waitFor(() => {
      expect(formRef.current?.getValues('derived')).toBe('target')
      expect(derivedWrites).toEqual([])
    })
  })

  it('honors preserveTouchedPaths and skips owned writes on preserved paths', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<FieldValues> | null } = { current: null }

    function Host() {
      const form = useForm({
        defaultValues: {
          driver: false,
          preserved: 'user',
        },
      })
      const session = useSchemaFormBaseline(form, {
        driver: false,
        preserved: 'user',
      })
      React.useEffect(() => {
        formRef.current = form as unknown as UseFormReturn<FieldValues>
      })

      return (
        <FormProvider {...form}>
          <FormSessionBaselineProvider value={session}>
            <FormValueSyncEffects
              valueSyncs={[
                {
                  dependsOn: ['driver'],
                  ownedPaths: ['preserved'],
                  preserveTouchedPaths: ['preserved'],
                  apply: (values, changedKeys) => {
                    if (!changedKeys.includes('driver')) return undefined
                    return { preserved: values.driver ? 'synced' : '' }
                  },
                },
              ]}
            />
            <button
              type="button"
              onClick={() => form.setValue('preserved', 'user', { shouldTouch: true })}
            >
              Touch preserved
            </button>
            <button
              type="button"
              onClick={() => form.setValue('driver', true, { shouldDirty: true })}
            >
              Enable driver
            </button>
          </FormSessionBaselineProvider>
        </FormProvider>
      )
    }

    render(<Host />)
    await user.click(screen.getByRole('button', { name: 'Touch preserved' }))
    await user.click(screen.getByRole('button', { name: 'Enable driver' }))

    await waitFor(() => {
      expect(formRef.current?.getValues('preserved')).toBe('user')
      expect(formRef.current?.getValues('driver')).toBe(true)
    })
  })

  it('updates owned derived paths on real driver changes and respects touched guards', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<FieldValues> | null } = { current: null }

    function Host() {
      const form = useForm({
        defaultValues: {
          driver: false,
          owned: '',
          other: 'user',
        },
      })
      const session = useSchemaFormBaseline(form, {
        driver: false,
        owned: '',
        other: 'user',
      })
      React.useEffect(() => {
        formRef.current = form as unknown as UseFormReturn<FieldValues>
      })

      return (
        <FormProvider {...form}>
          <FormSessionBaselineProvider value={session}>
            <FormValueSyncEffects
              valueSyncs={[
                {
                  dependsOn: ['driver'],
                  ownedPaths: ['owned'],
                  apply: (values, changedKeys) => {
                    if (!changedKeys.includes('driver')) return undefined
                    return {
                      owned: values.driver ? 'on' : '',
                      other: 'synced',
                    }
                  },
                },
              ]}
            />
            <button
              type="button"
              onClick={() => form.setValue('other', 'touched', { shouldTouch: true })}
            >
              Touch other
            </button>
            <button
              type="button"
              onClick={() => form.setValue('driver', true, { shouldDirty: true })}
            >
              Enable driver
            </button>
            <button
              type="button"
              onClick={() => form.setValue('driver', false, { shouldDirty: true })}
            >
              Disable driver
            </button>
            <button
              type="button"
              onClick={() => form.setValue('owned', 'manual', { shouldTouch: true })}
            >
              Touch owned
            </button>
          </FormSessionBaselineProvider>
        </FormProvider>
      )
    }

    render(<Host />)
    await user.click(screen.getByRole('button', { name: 'Touch other' }))
    await user.click(screen.getByRole('button', { name: 'Enable driver' }))

    await waitFor(() => {
      expect(formRef.current?.getValues('owned')).toBe('on')
      expect(formRef.current?.getValues('other')).toBe('touched')
    })

    await user.click(screen.getByRole('button', { name: 'Touch owned' }))
    await user.click(screen.getByRole('button', { name: 'Disable driver' }))
    await user.click(screen.getByRole('button', { name: 'Enable driver' }))

    await waitFor(() => {
      expect(formRef.current?.getValues('owned')).toBe('on')
    })
  })
})
