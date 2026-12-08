import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'

import { Form } from '../../../shells/form.client'
import type { FormItem } from '../../../field-config'
import { TELEPATHY_MILE_FEET } from '@rpg/contracts'

import { amountAfterJoinedPairUnitChange } from './joined-pair-field-renderer.lib'

const movementRowSchema = z.object({
  mode: z.string().min(1),
  feet: z.coerce.number().min(1),
})

beforeAll(() => {
  if (!HTMLElement.prototype.hasPointerCapture) {
    HTMLElement.prototype.hasPointerCapture = () => false
    HTMLElement.prototype.setPointerCapture = () => {}
    HTMLElement.prototype.releasePointerCapture = () => {}
  }
  if (!HTMLElement.prototype.scrollIntoView) {
    HTMLElement.prototype.scrollIntoView = () => {}
  }
})

const movementFields: FormItem[] = [
  {
    kind: 'array',
    name: 'movement',
    heading: { label: 'Movement' },
    addAction: { label: 'Add movement' },
    fields: [
      {
        kind: 'row',
        fields: [
          {
            type: 'select',
            name: 'mode',
            label: 'Mode',
            required: true,
            options: [{ value: 'walk', label: 'Walk' }],
            defaultValue: 'walk',
          },
          {
            type: 'joinedPair',
            label: 'Speed',
            required: true,
            start: {
              kind: 'select',
              name: 'feet',
              options: [
                { value: 30, label: '30' },
                { value: 60, label: '60' },
              ],
              defaultValue: 30,
              digits: 3,
              ariaLabel: 'Speed value',
            },
            end: {
              kind: 'label',
              text: 'ft.',
              ariaLabel: 'Speed unit',
            },
          },
        ],
      },
    ],
  },
]

const senseRangeFields: FormItem[] = [
  {
    type: 'joinedPair',
    label: 'Range',
    width: '1/3',
    start: {
      kind: 'select',
      name: 'senseRange',
      options: [
        { value: 60, label: '60' },
        { value: 120, label: '120' },
      ],
      digits: 3,
      defaultValue: 60,
      ariaLabel: 'Range',
    },
    end: {
      kind: 'label',
      text: 'ft.',
      ariaLabel: 'Range unit',
    },
  },
]

const wealthFields: FormItem[] = [
  {
    type: 'joinedPair',
    label: 'Currency',
    start: {
      kind: 'number',
      name: 'amount',
      digits: 2,
      ariaLabel: 'Amount',
    },
    end: {
      kind: 'select',
      name: 'currency',
      options: [
        { value: 'cp', label: 'CP' },
        { value: 'gp', label: 'GP' },
        { value: 'sp', label: 'SP' },
      ],
      sizingLabels: ['CP', 'GP', 'SP'],
      defaultValue: 'gp',
      ariaLabel: 'Currency unit',
    },
  },
]

describe('amountAfterJoinedPairUnitChange', () => {
  it('clears 120 feet when the unit becomes miles and keeps the amount when the unit is unchanged', () => {
    expect(amountAfterJoinedPairUnitChange(120, 'ft', 'mi')).toBeUndefined()
    expect(amountAfterJoinedPairUnitChange(500, 'ft', 'mi')).toBeUndefined()
    expect(amountAfterJoinedPairUnitChange(120, 'ft', 'ft')).toBe(120)
  })
})

const presentationTelepathyFields: FormItem[] = [
  {
    type: 'joinedPair',
    label: 'Telepathy',
    presetsByUnit: {
      ft: [
        { value: 60, label: '60' },
        { value: 120, label: '120' },
      ],
      mile: [{ value: TELEPATHY_MILE_FEET, label: '1' }],
    },
    presentationEndSelect: {
      unitFromStart: (start) => (start === TELEPATHY_MILE_FEET ? 'mile' : 'ft'),
      startAfterUnitChange: (start, _prev, next) => {
        if (next === 'mile') return TELEPATHY_MILE_FEET
        if (next === 'ft' && start === TELEPATHY_MILE_FEET) return undefined
        return start
      },
    },
    start: {
      kind: 'select',
      name: 'telepathy',
      options: [
        { value: 60, label: '60' },
        { value: 120, label: '120' },
      ],
      clearable: true,
      ariaLabel: 'Range value',
    },
    end: {
      kind: 'select',
      options: [
        { value: 'ft', label: 'ft.' },
        { value: 'mile', label: 'mile' },
      ],
      defaultValue: 'ft',
      ariaLabel: 'Range unit',
    },
  },
]

describe('JoinedPairFieldRenderer', () => {
  it('keeps a presentation end unit in local state and writes only the start path', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(
      <Form
        schema={z.object({ telepathy: z.number().optional() })}
        fields={presentationTelepathyFields}
        defaultValues={{ telepathy: 60 }}
        onSubmit={onSubmit}
        footer={<button type="submit">Save</button>}
      />,
    )

    const unit = screen.getByRole('combobox', { name: 'Range unit' })
    await user.click(unit)
    const listbox = await screen.findByRole('listbox')
    await user.click(within(listbox).getByRole('option', { name: 'mile' }))

    await waitFor(() => {
      expect(screen.getByRole('combobox', { name: 'Range value' })).toHaveTextContent('1')
    })
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(onSubmit).toHaveBeenCalledWith({ telepathy: TELEPATHY_MILE_FEET }, expect.anything())
  })

  it('passes sizingLabels through to the end select trigger', () => {
    render(
      <Form
        schema={z.object({ amount: z.number(), currency: z.string() })}
        fields={wealthFields}
        defaultValues={{ amount: 10, currency: 'gp' }}
        onSubmit={vi.fn()}
      />,
    )

    const trigger = screen.getByRole('combobox', { name: 'Currency unit' })
    expect(trigger.querySelectorAll('[data-select-sizing-label]')).toHaveLength(3)
  })

  it('renders the stored numeric select value for grant-style range fields', () => {
    render(
      <Form
        schema={z.object({ senseRange: z.coerce.number() })}
        fields={senseRangeFields}
        defaultValues={{ senseRange: 120 }}
        onSubmit={vi.fn()}
      />,
    )

    expect(screen.getByRole('combobox', { name: 'Range' })).toHaveTextContent('120')
  })

  it('shows Speed label error and highlights the start select when feet is invalid', async () => {
    const user = userEvent.setup()
    const schema = z.object({
      movement: z.array(movementRowSchema),
    })

    render(
      <Form
        schema={schema}
        fields={movementFields}
        defaultValues={{ movement: [{ mode: 'walk', feet: 0 }] }}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(screen.getByRole('alert')).toHaveTextContent(/at least 1/i)
    expect(screen.getByRole('combobox', { name: 'Speed value' })).toHaveAttribute(
      'aria-invalid',
      'true',
    )
  })

  it('surfaces feet path errors on the Speed group and start select', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()

    render(
      <Form
        schema={z.object({
          movement: z.array(
            z.object({
              mode: z.string(),
              feet: z.number().refine((value) => value === 99, 'Choose 99 feet.'),
            }),
          ),
        })}
        fields={movementFields}
        defaultValues={{ movement: [{ mode: 'walk', feet: 30 }] }}
        onSubmit={onSubmit}
        footer={<button type="submit">Save</button>}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(onSubmit).not.toHaveBeenCalled()
    expect(screen.getByText('Choose 99 feet.')).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Speed value' })).toHaveAttribute(
      'aria-invalid',
      'true',
    )
  })
})
