import * as React from 'react'
import { z } from 'zod'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FormProvider, useForm, type FieldValues, type UseFormReturn } from 'react-hook-form'
import { describe, expect, it, vi } from 'vitest'

import type { FormItem } from '../field-config'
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
})
