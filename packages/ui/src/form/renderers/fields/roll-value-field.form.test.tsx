import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { z } from 'zod'

import { Form } from '../../shells/form.client'
import type { FormItem } from '../../field-config'
import { submitAndExpectPayload } from '../../test-utils'

const schema = z.object({
  damage: z.object({
    dice: z
      .object({
        count: z.coerce.number().int().optional(),
        faces: z.coerce.number().int().optional(),
      })
      .optional(),
    flatOperator: z.enum(['+', '-']).optional(),
    flatAmount: z.coerce.number().int().min(0).optional(),
  }),
})

const fields: FormItem[] = [
  {
    type: 'rollValue',
    name: 'damage',
    label: 'Damage roll',
    width: 'auto',
  },
]

const requiredFields: FormItem[] = [
  {
    type: 'rollValue',
    name: 'damage',
    label: 'Damage roll',
    required: true,
    width: 'auto',
  },
]

describe('Form rollValue field', () => {
  it('mounts required controls without seeding dice atoms', () => {
    render(
      <Form
        schema={schema}
        fields={requiredFields}
        onSubmit={vi.fn()}
        footer={(form) => (
          <>
            <output data-testid="roll-atoms">
              {JSON.stringify({
                damage: form.getValues('damage'),
                count: form.getValues('damage.dice.count'),
                faces: form.getValues('damage.dice.faces'),
              })}
            </output>
            <button type="submit">Save</button>
          </>
        )}
      />,
    )

    expect(screen.getByLabelText('Number of dice')).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Die size' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Add dice' })).not.toBeInTheDocument()
    expect(JSON.parse(screen.getByTestId('roll-atoms').textContent ?? '{}')).toEqual({
      damage: undefined,
      count: undefined,
      faces: undefined,
    })
  })

  it('does not store suggested dice until add dice', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()

    render(
      <Form
        schema={schema}
        fields={fields}
        onSubmit={onSubmit}
        footer={<button type="submit">Save</button>}
      />,
    )

    expect(screen.getByRole('button', { name: 'Add dice' })).toBeInTheDocument()
    expect(screen.queryByLabelText('Number of dice')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Add dice' }))
    expect(screen.getByLabelText('Number of dice')).toHaveValue(1)
    await submitAndExpectPayload(user, onSubmit, {
      damage: {
        dice: { count: 1, faces: 6 },
      },
    })
  })

  it('commits default d6 when required damage count is entered without selecting die size', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()

    render(
      <Form
        schema={schema}
        fields={requiredFields}
        onSubmit={onSubmit}
        footer={(form) => (
          <>
            <output data-testid="roll-atoms">{JSON.stringify(form.getValues('damage'))}</output>
            <button type="submit">Save</button>
          </>
        )}
      />,
    )

    await user.type(screen.getByLabelText('Number of dice'), '2')
    await waitFor(() => {
      expect(JSON.parse(screen.getByTestId('roll-atoms').textContent ?? 'null')).toEqual({
        dice: { count: 2, faces: 6 },
      })
    })
  })

  it('binds nested roll paths and optional flat modifier defaults', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()

    render(
      <Form
        schema={schema}
        fields={fields}
        defaultValues={{ damage: { dice: { count: 1, faces: 8 } } }}
        onSubmit={onSubmit}
        footer={<button type="submit">Save</button>}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Add modifier' }))
    await submitAndExpectPayload(user, onSubmit, {
      damage: {
        dice: { count: 1, faces: 8 },
        flatOperator: '+',
        flatAmount: 0,
      },
    })
  })
})
