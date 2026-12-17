/**
 * @vitest-environment jsdom
 */
import { z } from 'zod'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { UseFormReturn } from 'react-hook-form'

import type { FormItem } from '../field-config'
import { defineDependentField } from '../form-authoring'
import { useFormUiContext } from '../context/form-ui.context'
import { useFormValidationPresentation } from '../hooks/use-form-validation-presentation.client'
import { Form } from '../shells/form.client'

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

const schema = z.object({
  enabled: z.boolean(),
  detail: z.string().min(1, 'Detail is required'),
  name: z.string().min(1, 'Name is required'),
})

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

    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByText('Name is required')).toBeInTheDocument()
    expect(screen.getByText('Detail is required')).toBeInTheDocument()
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

    await user.click(screen.getByRole('switch', { name: 'Enabled' }))
    const detailAgain = await screen.findByRole('textbox', { name: 'Detail' })
    await waitFor(() => {
      expect(screen.getByTestId('reveal:detail')).toHaveAttribute('data-revealed', 'yes')
      expect(screen.getByText('Detail is required')).toBeInTheDocument()
      expect(detailAgain).toHaveAttribute('aria-invalid', 'true')
    })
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
})
