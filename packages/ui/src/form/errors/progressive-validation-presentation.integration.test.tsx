/**
 * @vitest-environment jsdom
 */
import * as React from 'react'
import { z } from 'zod'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { useController, type UseFormReturn } from 'react-hook-form'

import type { FormItem } from '../field-config'
import * as memoizedEvaluator from '../lifecycle/memoized-form-evaluator.lib'
import { defineDependentField } from '../form-authoring'
import { useFormUiContext } from '../context/form-ui.context'
import { useFormValidationPresentation } from '../hooks/use-form-validation-presentation.client'
import { Form } from '../shells/form.client'
import { TabbedForm, type TabbedFormTab } from '../shells/tabbed-form.client'

function RevealState({ path }: { path: string }) {
  const { revealedPaths } = useFormValidationPresentation()
  return (
    <span
      data-testid={`reveal:${path}`}
      data-revealed={revealedPaths.has(path) ? 'yes' : 'no'}
      aria-hidden
    />
  )
}

function ResetPresentationButton() {
  const { resetValidationPresentation } = useFormUiContext()
  return (
    <button type="button" onClick={() => resetValidationPresentation()}>
      Reset presentation
    </button>
  )
}

function StableRevealProbe({ stableKey }: { stableKey: string }) {
  const { validationSessionRevealedPaths } = useFormUiContext()
  return (
    <span
      data-testid={`stable-reveal:${stableKey}`}
      data-revealed={validationSessionRevealedPaths.has(stableKey) ? 'yes' : 'no'}
      aria-hidden
    />
  )
}

function RegisterArrayItemDomainId({ name }: { name: string }) {
  useController({ name: name as 'traits.0.id' })
  return null
}

function SuccessfulSaveSessionFooter({
  onBindReset,
}: {
  onBindReset: (reset: () => void) => void
}) {
  const { resetValidationPresentation } = useFormUiContext()
  React.useEffect(() => {
    onBindReset(resetValidationPresentation)
  }, [onBindReset, resetValidationPresentation])

  return (
    <>
      <RevealState path="name" />
      <button type="submit">Save</button>
    </>
  )
}

const schema = z.object({
  enabled: z.boolean(),
  detail: z.string().min(1, 'Detail is required'),
  name: z.string().min(1, 'Name is required'),
})

const progressiveEvaluateSpy = vi.fn()

function installProgressiveEvaluateSpy() {
  const originalCreate = memoizedEvaluator.createMemoizedFormEvaluator
  let factoryCalls = 0
  vi.spyOn(memoizedEvaluator, 'createMemoizedFormEvaluator').mockImplementation(
    (formSchema, formFields) => {
      factoryCalls += 1
      const inner = originalCreate(formSchema, formFields)
      // `<Form>` builds resolver evaluation first, progressive evaluation second.
      if (factoryCalls % 2 !== 0) {
        return inner
      }
      return (values) => {
        progressiveEvaluateSpy(values)
        return inner(values)
      }
    },
  )
}

describe('progressive validation presentation', () => {
  it('reveals conditional required fields without error text until touch', async () => {
    const user = userEvent.setup()
    const fields: FormItem[] = [
      defineDependentField({
        kind: 'dependent',
        controller: { type: 'switch', name: 'enabled', label: 'Enabled' },
        dependents: {
          fields: [{ type: 'text', name: 'detail', label: 'Detail', required: true }],
        },
      }),
    ]

    render(
      <Form
        schema={schema}
        fields={fields}
        defaultValues={{ enabled: false, name: 'x' }}
        onSubmit={vi.fn()}
      />,
    )

    await user.click(screen.getByRole('switch', { name: 'Enabled' }))
    await screen.findByRole('textbox', { name: 'Detail' })
    expect(screen.queryByText('Detail is required')).not.toBeInTheDocument()
  })

  it('shows all eligible errors after failed submit', async () => {
    installProgressiveEvaluateSpy()
    try {
      const user = userEvent.setup()
      const fields: FormItem[] = [
        { type: 'text', name: 'name', label: 'Name', required: true },
        defineDependentField({
          kind: 'dependent',
          controller: { type: 'switch', name: 'enabled', label: 'Enabled' },
          dependents: {
            fields: [{ type: 'text', name: 'detail', label: 'Detail', required: true }],
          },
        }),
      ]

      render(
        <Form
          schema={schema}
          fields={fields}
          defaultValues={{ enabled: true, name: '', detail: '' }}
          onSubmit={vi.fn()}
          footer={<button type="submit">Save</button>}
        />,
      )

      progressiveEvaluateSpy.mockClear()
      await user.click(screen.getByRole('button', { name: 'Save' }))
      expect(await screen.findByText('Name is required')).toBeInTheDocument()
      expect(screen.getByText('Detail is required')).toBeInTheDocument()
      expect(progressiveEvaluateSpy).not.toHaveBeenCalled()
    } finally {
      vi.restoreAllMocks()
    }
  })

  it('reveals a required text field when validation runs after commit', async () => {
    let formRef: UseFormReturn<{ name: string }> | undefined
    const fields: FormItem[] = [{ type: 'text', name: 'name', label: 'Name', required: true }]

    render(
      <Form
        schema={schema.pick({ name: true })}
        fields={fields}
        defaultValues={{ name: '' }}
        onSubmit={vi.fn()}
        footer={(form) => {
          formRef = form
          return null
        }}
      />,
    )

    await act(async () => {
      await formRef!.trigger('name')
    })

    await waitFor(() => {
      expect(formRef!.getFieldState('name').error?.message).toBe('Name is required')
    })
    expect(screen.queryByText('Name is required')).not.toBeInTheDocument()
    const unrevealedInput = screen.getByRole('textbox', { name: 'Name' })
    expect(unrevealedInput).not.toHaveAttribute('aria-invalid', 'true')
    expect(
      unrevealedInput.closest('[data-field-anatomy]')?.querySelector('[data-field-message-region]'),
    ).toBeNull()
  })

  it('does not reveal a required text field on keystrokes before the first blur', async () => {
    const user = userEvent.setup()
    const fields: FormItem[] = [{ type: 'text', name: 'name', label: 'Name', required: true }]

    render(
      <Form
        schema={schema.pick({ name: true })}
        fields={fields}
        defaultValues={{ name: '' }}
        onSubmit={vi.fn()}
      />,
    )

    const input = screen.getByRole('textbox', { name: 'Name' })
    await user.type(input, 'a')
    expect(screen.queryByText('Name is required')).not.toBeInTheDocument()
    expect(input).not.toHaveAttribute('aria-invalid', 'true')
  })

  it('reveals a required text field on first blur', async () => {
    const user = userEvent.setup()
    let formRef: UseFormReturn<{ name: string }> | undefined
    const fields: FormItem[] = [{ type: 'text', name: 'name', label: 'Name', required: true }]

    render(
      <Form
        schema={schema.pick({ name: true })}
        fields={fields}
        defaultValues={{ name: '' }}
        onSubmit={vi.fn()}
        footer={(form) => {
          formRef = form
          return <RevealState path="name" />
        }}
      />,
    )

    const input = screen.getByRole('textbox', { name: 'Name' })
    await user.click(input)
    await user.tab()

    await waitFor(() => {
      expect(screen.getByTestId('reveal:name')).toHaveAttribute('data-revealed', 'yes')
    })
    await waitFor(() => {
      expect(formRef!.getFieldState('name').error?.message).toBe('Name is required')
    })
    await waitFor(() => {
      expect(input).toHaveAttribute('aria-invalid', 'true')
      expect(screen.getByText('Name is required')).toBeInTheDocument()
    })
    expect(
      input.closest('[data-field-anatomy]')?.querySelector('[data-field-message-region]'),
    ).not.toBeNull()
  })

  it('reveals an invalid switch on first change without waiting for blur', async () => {
    const user = userEvent.setup()
    let formRef: UseFormReturn<{ accept: boolean }> | undefined
    const acceptSchema = z.object({
      accept: z.boolean().refine((value) => value, 'Must accept terms'),
    })
    const fields: FormItem[] = [{ type: 'switch', name: 'accept', label: 'Accept terms' }]

    render(
      <Form
        schema={acceptSchema}
        fields={fields}
        defaultValues={{ accept: true }}
        onSubmit={vi.fn()}
        footer={(form) => {
          formRef = form
          return <RevealState path="accept" />
        }}
      />,
    )

    const toggle = screen.getByRole('switch', { name: 'Accept terms' })
    await user.click(toggle)

    await waitFor(() => {
      expect(screen.getByTestId('reveal:accept')).toHaveAttribute('data-revealed', 'yes')
    })
    await waitFor(() => {
      expect(formRef!.getFieldState('accept').error?.message).toBe('Must accept terms')
    })
    await waitFor(() => {
      expect(toggle).toHaveAttribute('aria-invalid', 'true')
      expect(screen.getByText('Must accept terms')).toBeInTheDocument()
    })
  })

  it('does not run a second change-commit validation when a switch only blurs', async () => {
    const user = userEvent.setup()
    const acceptSchema = z.object({
      accept: z.boolean().refine((value) => value, 'Must accept terms'),
    })
    const fields: FormItem[] = [{ type: 'switch', name: 'accept', label: 'Accept terms' }]

    render(
      <Form
        schema={acceptSchema}
        fields={fields}
        defaultValues={{ accept: false }}
        onSubmit={vi.fn()}
      />,
    )

    const toggle = screen.getByRole('switch', { name: 'Accept terms' })
    await user.click(toggle)
    expect(screen.queryByText('Must accept terms')).not.toBeInTheDocument()

    await user.tab()
    expect(screen.queryByText('Must accept terms')).not.toBeInTheDocument()
  })

  it('reveals a required select on first value change without waiting for blur', async () => {
    let formRef: UseFormReturn<{ rarity: string }> | undefined
    const raritySchema = z.object({
      rarity: z.string().refine((value) => value === 'rare', 'Pick rare'),
    })
    const fields: FormItem[] = [
      {
        type: 'select',
        name: 'rarity',
        label: 'Rarity',
        options: [
          { label: 'Common', value: 'common' },
          { label: 'Rare', value: 'rare' },
        ],
        defaultValue: 'rare',
      },
    ]

    render(
      <Form
        schema={raritySchema}
        fields={fields}
        defaultValues={{ rarity: 'rare' }}
        onSubmit={vi.fn()}
        footer={(form) => {
          formRef = form
          return <RevealState path="rarity" />
        }}
      />,
    )

    const nativeSelect = document.querySelector('select[name="rarity"]')
    expect(nativeSelect).toBeTruthy()
    fireEvent.change(nativeSelect!, { target: { value: 'common' } })

    await waitFor(() => {
      expect(screen.getByTestId('reveal:rarity')).toHaveAttribute('data-revealed', 'yes')
    })
    await waitFor(() => {
      expect(formRef!.getFieldState('rarity').error?.message).toBe('Pick rare')
    })
    await waitFor(() => {
      const rarityControl = screen.getByRole('combobox', { name: 'Rarity' })
      expect(rarityControl).toHaveAttribute('aria-invalid', 'true')
      expect(screen.getByText('Pick rare')).toBeInTheDocument()
    })
  })

  it('suppresses inactive dependent paths after disable', async () => {
    const user = userEvent.setup()
    const fields: FormItem[] = [
      { type: 'text', name: 'name', label: 'Name', required: true },
      defineDependentField({
        kind: 'dependent',
        controller: { type: 'switch', name: 'enabled', label: 'Enabled' },
        dependents: {
          fields: [{ type: 'text', name: 'detail', label: 'Detail', required: true }],
        },
      }),
    ]

    render(
      <Form
        schema={schema}
        fields={fields}
        defaultValues={{ enabled: true, detail: '', name: 'ok' }}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByText('Detail is required')).toBeInTheDocument()

    await user.click(screen.getByRole('switch', { name: 'Enabled' }))
    await waitFor(() => {
      expect(screen.queryByText('Detail is required')).not.toBeInTheDocument()
    })
  })

  it('does not reveal a dependent when it appears without a commit', async () => {
    const user = userEvent.setup()
    const fields: FormItem[] = [
      defineDependentField({
        kind: 'dependent',
        controller: { type: 'switch', name: 'enabled', label: 'Enabled' },
        dependents: {
          fields: [{ type: 'text', name: 'detail', label: 'Detail', required: true }],
        },
      }),
    ]

    render(
      <Form
        schema={schema}
        fields={fields}
        defaultValues={{ enabled: false, detail: '' }}
        onSubmit={vi.fn()}
        footer={<RevealState path="detail" />}
      />,
    )

    await user.click(screen.getByRole('switch', { name: 'Enabled' }))
    const detail = await screen.findByRole('textbox', { name: 'Detail' })
    expect(detail).not.toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByTestId('reveal:detail')).toHaveAttribute('data-revealed', 'no')
    expect(screen.queryByText('Detail is required')).not.toBeInTheDocument()
  })

  it('remembers reveal after hiding and showing a committed dependent', async () => {
    installProgressiveEvaluateSpy()
    try {
      const user = userEvent.setup()
      const fields: FormItem[] = [
        defineDependentField({
          kind: 'dependent',
          controller: { type: 'switch', name: 'enabled', label: 'Enabled' },
          dependents: {
            fields: [{ type: 'text', name: 'detail', label: 'Detail', required: true }],
          },
        }),
      ]

      render(
        <Form
          schema={schema}
          fields={fields}
          defaultValues={{ enabled: true, detail: '' }}
          onSubmit={vi.fn()}
          footer={<RevealState path="detail" />}
        />,
      )

      const detail = screen.getByRole('textbox', { name: 'Detail' })
      await user.click(detail)
      await user.tab()

      await waitFor(() => {
        expect(screen.getByTestId('reveal:detail')).toHaveAttribute('data-revealed', 'yes')
        expect(screen.getByText('Detail is required')).toBeInTheDocument()
      })

      await user.click(screen.getByRole('switch', { name: 'Enabled' }))
      await waitFor(() => {
        expect(screen.queryByText('Detail is required')).not.toBeInTheDocument()
      })

      progressiveEvaluateSpy.mockClear()

      await user.click(screen.getByRole('switch', { name: 'Enabled' }))
      const detailAgain = await screen.findByRole('textbox', { name: 'Detail' })
      await waitFor(() => {
        expect(screen.getByTestId('reveal:detail')).toHaveAttribute('data-revealed', 'yes')
        expect(screen.getByText('Detail is required')).toBeInTheDocument()
        expect(detailAgain).toHaveAttribute('aria-invalid', 'true')
      })
      expect(progressiveEvaluateSpy.mock.calls.length).toBeLessThanOrEqual(1)
    } finally {
      vi.restoreAllMocks()
    }
  })

  it('clears reveal on resetValidationPresentation until the field is committed again', async () => {
    const user = userEvent.setup()
    const fields: FormItem[] = [{ type: 'text', name: 'name', label: 'Name', required: true }]

    render(
      <Form
        schema={schema.pick({ name: true })}
        fields={fields}
        defaultValues={{ name: '' }}
        onSubmit={vi.fn()}
        footer={() => (
          <>
            <RevealState path="name" />
            <ResetPresentationButton />
          </>
        )}
      />,
    )

    const input = screen.getByRole('textbox', { name: 'Name' })
    await user.click(input)
    await user.tab()

    await waitFor(() => {
      expect(screen.getByTestId('reveal:name')).toHaveAttribute('data-revealed', 'yes')
      expect(screen.getByText('Name is required')).toBeInTheDocument()
    })

    await user.click(screen.getByRole('button', { name: 'Reset presentation' }))

    await waitFor(() => {
      expect(screen.getByTestId('reveal:name')).toHaveAttribute('data-revealed', 'no')
      expect(screen.queryByText('Name is required')).not.toBeInTheDocument()
      expect(input).not.toHaveAttribute('aria-invalid', 'true')
    })
  })

  it('expands untouched required fields after a failed submit', async () => {
    const user = userEvent.setup()
    const fields: FormItem[] = [
      { type: 'text', name: 'name', label: 'Name', required: true },
      { type: 'text', name: 'nickname', label: 'Nickname', required: true },
    ]
    const multiSchema = z.object({
      name: z.string().min(1, 'Name is required'),
      nickname: z.string().min(1, 'Nickname is required'),
    })

    render(
      <Form
        schema={multiSchema}
        fields={fields}
        defaultValues={{ name: '', nickname: '' }}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => {
      const nameInput = screen.getByRole('textbox', { name: 'Name' })
      const nicknameInput = screen.getByRole('textbox', { name: 'Nickname' })
      expect(nameInput).toHaveAttribute('aria-invalid', 'true')
      expect(nicknameInput).toHaveAttribute('aria-invalid', 'true')
      expect(screen.getByText('Name is required')).toBeInTheDocument()
      expect(screen.getByText('Nickname is required')).toBeInTheDocument()
    })
  })

  it('leaves progressive chrome quiet when validation runs without a submit attempt', async () => {
    let formRef: UseFormReturn<{ name: string }> | undefined
    const fields: FormItem[] = [{ type: 'text', name: 'name', label: 'Name', required: true }]

    render(
      <Form
        schema={schema.pick({ name: true })}
        fields={fields}
        defaultValues={{ name: '' }}
        onSubmit={vi.fn()}
        footer={(form) => {
          formRef = form
          return <RevealState path="name" />
        }}
      />,
    )

    await act(async () => {
      await formRef!.trigger('name')
    })

    await waitFor(() => {
      expect(formRef!.getFieldState('name').error?.message).toBe('Name is required')
    })
    expect(screen.getByTestId('reveal:name')).toHaveAttribute('data-revealed', 'no')
    expect(screen.getByRole('textbox', { name: 'Name' })).not.toHaveAttribute(
      'aria-invalid',
      'true',
    )
    expect(screen.queryByText('Name is required')).not.toBeInTheDocument()
  })

  it('does not reveal untouched fields when switching tabs', async () => {
    const user = userEvent.setup()
    const tabSchema = z.object({
      name: z.string().min(1, 'Name is required'),
      notes: z.string().min(1, 'Notes are required'),
    })
    const tabs: TabbedFormTab[] = [
      {
        id: 'identity',
        label: 'Identity',
        fields: [{ type: 'text', name: 'name', label: 'Name', required: true }],
      },
      {
        id: 'notes',
        label: 'Notes',
        fields: [{ type: 'text', name: 'notes', label: 'Notes', required: true }],
      },
    ]

    render(
      <TabbedForm
        schema={tabSchema}
        tabs={tabs}
        defaultValues={{ name: 'ok', notes: '' }}
        onSubmit={vi.fn()}
        footer={<RevealState path="notes" />}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Notes' }))
    const notes = await screen.findByRole('textbox', { name: 'Notes' })
    expect(notes).not.toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByTestId('reveal:notes')).toHaveAttribute('data-revealed', 'no')
    expect(screen.queryByText('Notes are required')).not.toBeInTheDocument()
  })

  it('keeps the last committed value presentation after rapid invalid and valid select changes', async () => {
    let formRef: UseFormReturn<{ rarity: string }> | undefined
    const raritySchema = z.object({
      rarity: z.string().refine((value) => value === 'rare', 'Pick rare'),
    })
    const fields: FormItem[] = [
      {
        type: 'select',
        name: 'rarity',
        label: 'Rarity',
        options: [
          { label: 'Common', value: 'common' },
          { label: 'Rare', value: 'rare' },
        ],
        defaultValue: 'rare',
      },
    ]

    render(
      <Form
        schema={raritySchema}
        fields={fields}
        defaultValues={{ rarity: 'rare' }}
        onSubmit={vi.fn()}
        footer={(form) => {
          formRef = form
          return <RevealState path="rarity" />
        }}
      />,
    )

    const nativeSelect = document.querySelector('select[name="rarity"]')
    expect(nativeSelect).toBeTruthy()
    fireEvent.change(nativeSelect!, { target: { value: 'common' } })
    fireEvent.change(nativeSelect!, { target: { value: 'rare' } })

    await waitFor(() => {
      expect(formRef!.getFieldState('rarity').error).toBeUndefined()
    })
    const rarityControl = screen.getByRole('combobox', { name: 'Rarity' })
    expect(rarityControl).not.toHaveAttribute('aria-invalid', 'true')
    expect(screen.queryByText('Pick rare')).not.toBeInTheDocument()
    expect(screen.getByTestId('reveal:rarity')).toHaveAttribute('data-revealed', 'yes')
  })

  it('does not reveal an untouched sibling updated by a cross-field refinement', async () => {
    const user = userEvent.setup()
    const crossSchema = z
      .object({
        leader: z.string(),
        follower: z.string(),
      })
      .superRefine((values, ctx) => {
        if (values.leader === 'go' && values.follower !== 'ready') {
          ctx.addIssue({
            code: 'custom',
            message: 'Follower must be ready.',
            path: ['follower'],
          })
        }
      })
    const fields: FormItem[] = [
      { type: 'text', name: 'leader', label: 'Leader' },
      { type: 'text', name: 'follower', label: 'Follower' },
    ]

    render(
      <Form
        schema={crossSchema}
        fields={fields}
        defaultValues={{ leader: '', follower: '' }}
        onSubmit={vi.fn()}
        footer={() => (
          <>
            <RevealState path="leader" />
            <RevealState path="follower" />
          </>
        )}
      />,
    )

    const leaderInput = screen.getByRole('textbox', { name: 'Leader' })
    await user.type(leaderInput, 'go')
    await user.tab()

    await waitFor(() => {
      expect(screen.getByTestId('reveal:leader')).toHaveAttribute('data-revealed', 'yes')
    })

    const followerInput = screen.getByRole('textbox', { name: 'Follower' })
    expect(followerInput).not.toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByTestId('reveal:follower')).toHaveAttribute('data-revealed', 'no')
    expect(screen.queryByText('Follower must be ready.')).not.toBeInTheDocument()
  })

  it('keeps row-owned errors accessible without an empty inline message track after failed save', async () => {
    const user = userEvent.setup()
    const grantSchema = z.object({
      grants: z.array(
        z.object({
          rarity: z.string().min(1, 'Choose a rarity.'),
          quantity: z.string().min(1, 'Choose a quantity.'),
        }),
      ),
    })
    const fields: FormItem[] = [
      {
        kind: 'array',
        name: 'grants',
        heading: { label: 'Grants' },
        errorPlacement: 'row',
        item: {
          variant: 'compact',
          header: { fallback: (index) => `Grant ${index + 1}`, srOnly: true },
        },
        fields: [
          { type: 'select', name: 'rarity', label: 'Rarity', options: [], required: true },
          { type: 'text', name: 'quantity', label: 'Quantity', required: true },
        ],
        addAction: { label: 'Add grant' },
        min: 1,
      },
    ]

    render(
      <Form
        schema={grantSchema}
        fields={fields}
        defaultValues={{ grants: [{ rarity: '', quantity: '' }] }}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => {
      expect(screen.getByRole('combobox', { name: 'Rarity' })).toHaveAttribute(
        'aria-invalid',
        'true',
      )
    })
    expect(screen.queryByText('Choose a rarity.')).not.toBeInTheDocument()
    const summary = screen.getByRole('alert')
    expect(summary).toHaveTextContent('Choose a rarity.')
    const rarityControl = screen.getByRole('combobox', { name: 'Rarity' })
    const describedBy = rarityControl.getAttribute('aria-describedby')
    expect(describedBy).toBeTruthy()
    expect(describedBy).toEqual(expect.stringContaining('summary'))
    expect(
      rarityControl.closest('[data-field-anatomy]')?.querySelector('[data-field-message-region]'),
    ).toBeNull()
  })

  it('shows border and message together after fix, then on the next invalid edit without save', async () => {
    const user = userEvent.setup()
    const fields: FormItem[] = [{ type: 'text', name: 'name', label: 'Name', required: true }]

    render(
      <Form
        schema={schema.pick({ name: true })}
        fields={fields}
        defaultValues={{ name: '' }}
        onSubmit={vi.fn()}
      />,
    )

    const input = screen.getByRole('textbox', { name: 'Name' })
    await user.click(input)
    await user.tab()

    await waitFor(() => {
      expect(input).toHaveAttribute('aria-invalid', 'true')
      expect(screen.getByText('Name is required')).toBeInTheDocument()
    })

    await user.click(input)
    await user.clear(input)
    await user.type(input, 'ok')
    await waitFor(() => {
      expect(input).not.toHaveAttribute('aria-invalid', 'true')
      expect(screen.queryByText('Name is required')).not.toBeInTheDocument()
    })

    await user.clear(input)
    await user.tab()

    await waitFor(() => {
      expect(input).toHaveAttribute('aria-invalid', 'true')
      expect(screen.getByText('Name is required')).toBeInTheDocument()
    })
  })

  it('keeps array row reveal on the stable identity after reorder', async () => {
    installProgressiveEvaluateSpy()
    try {
      const user = userEvent.setup()
      const traitsSchema = z.object({
        traits: z.array(
          z.object({
            id: z.string(),
            name: z.string().min(1, 'Trait name is required'),
          }),
        ),
      })
      const fields: FormItem[] = [
        {
          kind: 'slot',
          composition: 'effect',
          name: '_registerTraitIds',
          render: () => (
            <>
              <RegisterArrayItemDomainId name="traits.0.id" />
              <RegisterArrayItemDomainId name="traits.1.id" />
            </>
          ),
        },
        {
          kind: 'array',
          name: 'traits',
          heading: { label: 'Traits' },
          item: { collapseKey: 'id' },
          fields: [{ type: 'text', name: 'name', label: 'Name', required: true }],
          addAction: { label: 'Add trait' },
          min: 2,
        },
      ]
      let formRef: UseFormReturn<z.infer<typeof traitsSchema>> | undefined

      render(
        <Form
          schema={traitsSchema}
          fields={fields}
          defaultValues={{
            traits: [
              { id: 't1', name: '' },
              { id: 't2', name: 'ok' },
            ],
          }}
          onSubmit={vi.fn()}
          footer={(form) => {
            formRef = form
            return (
              <>
                <RevealState path="traits.0.name" />
                <RevealState path="traits.1.name" />
                <StableRevealProbe stableKey="traits:t1:name" />
                <button
                  type="button"
                  onClick={() => {
                    const traits = form.getValues('traits')
                    form.setValue('traits', [traits[1]!, traits[0]!], {
                      shouldValidate: false,
                      shouldDirty: true,
                    })
                  }}
                >
                  Reverse traits
                </button>
              </>
            )
          }}
        />,
      )

      const nameInputs = screen.getAllByRole('textbox', { name: 'Name' })
      await user.click(nameInputs[0]!)
      fireEvent.blur(nameInputs[0]!)

      await waitFor(() => {
        expect(screen.getByTestId('stable-reveal:traits:t1:name')).toHaveAttribute(
          'data-revealed',
          'yes',
        )
        expect(formRef!.getFieldState('traits.0.name').error?.message).toBe(
          'Trait name is required',
        )
      })

      progressiveEvaluateSpy.mockClear()

      await user.click(screen.getByRole('button', { name: 'Reverse traits' }))

      await waitFor(() => {
        expect(formRef!.getValues('traits')[0]?.id).toBe('t2')
        expect(formRef!.getValues('traits')[1]?.id).toBe('t1')
      })
      expect(progressiveEvaluateSpy.mock.calls.length).toBeLessThanOrEqual(1)

      const reorderedInputs = screen.getAllByRole('textbox', { name: 'Name' })
      expect(reorderedInputs[0]).toHaveValue('ok')
      expect(reorderedInputs[1]).toHaveValue('')
      expect(screen.getByTestId('reveal:traits.0.name')).toHaveAttribute('data-revealed', 'no')
      expect(screen.getByTestId('reveal:traits.1.name')).toHaveAttribute('data-revealed', 'yes')
      expect(screen.getByTestId('stable-reveal:traits:t1:name')).toHaveAttribute(
        'data-revealed',
        'yes',
      )
      expect(reorderedInputs[1]).toHaveValue('')
    } finally {
      vi.restoreAllMocks()
    }
  })

  it('clears reveal after a successful save resets the validation session', async () => {
    const user = userEvent.setup()
    const resetAfterSaveRef: { current: (() => void) | undefined } = { current: undefined }
    const bindReset = (reset: () => void) => {
      resetAfterSaveRef.current = reset
    }
    const onSubmit = vi.fn(() => {
      resetAfterSaveRef.current?.()
    })
    const fields: FormItem[] = [{ type: 'text', name: 'name', label: 'Name', required: true }]

    render(
      <Form
        schema={schema.pick({ name: true })}
        fields={fields}
        defaultValues={{ name: '' }}
        onSubmit={onSubmit}
        footer={<SuccessfulSaveSessionFooter onBindReset={bindReset} />}
      />,
    )

    const input = screen.getByRole('textbox', { name: 'Name' })
    await user.click(input)
    await user.tab()

    await waitFor(() => {
      expect(screen.getByTestId('reveal:name')).toHaveAttribute('data-revealed', 'yes')
      expect(input).toHaveAttribute('aria-invalid', 'true')
    })

    await user.type(input, 'ok')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1)
      expect(screen.getByTestId('reveal:name')).toHaveAttribute('data-revealed', 'no')
      expect(input).not.toHaveAttribute('aria-invalid', 'true')
    })

    await user.clear(input)
    expect(input).not.toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByTestId('reveal:name')).toHaveAttribute('data-revealed', 'no')

    await user.tab()
    await waitFor(() => {
      expect(screen.getByTestId('reveal:name')).toHaveAttribute('data-revealed', 'yes')
      expect(input).toHaveAttribute('aria-invalid', 'true')
    })
  })

  it('does not expand progressive chrome when persist fails without field issues', async () => {
    const user = userEvent.setup()
    const persistSchema = z.object({
      name: z.string().min(1, 'Name is required'),
      notes: z.string().min(1, 'Notes are required'),
    })
    const fields: FormItem[] = [
      { type: 'text', name: 'name', label: 'Name', required: true },
      { type: 'text', name: 'notes', label: 'Notes', required: true },
    ]

    function PersistFailureForm() {
      const [formError, setFormError] = React.useState<string | null>(null)
      return (
        <Form
          schema={persistSchema}
          fields={fields}
          defaultValues={{ name: 'Ada', notes: 'prefilled' }}
          formError={formError}
          onSubmit={() => {
            setFormError('Could not save.')
            throw new Error('Persist failed')
          }}
          footer={() => (
            <>
              <RevealState path="name" />
              <RevealState path="notes" />
              <button type="submit">Save</button>
            </>
          )}
        />
      )
    }

    render(<PersistFailureForm />)

    const notesInput = screen.getByRole('textbox', { name: 'Notes' })
    expect(notesInput).not.toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByTestId('reveal:notes')).toHaveAttribute('data-revealed', 'no')

    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Could not save.')
    })
    expect(notesInput).not.toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByRole('textbox', { name: 'Name' })).not.toHaveAttribute(
      'aria-invalid',
      'true',
    )
    expect(screen.getByTestId('reveal:notes')).toHaveAttribute('data-revealed', 'no')
    expect(screen.getByTestId('reveal:name')).toHaveAttribute('data-revealed', 'no')
    expect(screen.queryByText('Notes are required')).not.toBeInTheDocument()
    expect(screen.queryByText('Name is required')).not.toBeInTheDocument()
  })
})
