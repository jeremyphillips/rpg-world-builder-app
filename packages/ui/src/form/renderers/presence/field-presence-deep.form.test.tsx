import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FormProvider, useForm, useFormContext, useFormState } from 'react-hook-form'

import { FormItems } from '../../containers/form-items.client'
import type { FormItem } from '../../field-config'

function Harness({
  items,
  defaultValues = {},
}: {
  items: FormItem[]
  defaultValues?: Record<string, unknown>
}) {
  const form = useForm({ defaultValues })
  return (
    <FormProvider {...form}>
      <DirtyFlag />
      <FormItems items={items} idPrefix="deep" />
    </FormProvider>
  )
}

function DirtyFlag() {
  const { isDirty } = useFormState()
  return <output data-testid="dirty">{String(isDirty)}</output>
}

const textItem = {
  type: 'text',
  name: 'note',
  label: 'Note',
  hint: { text: 'Keep it short', position: 'below-control' },
  optionalDisclosure: {
    intent: 'add',
    addLabel: 'Add note',
    removeLabel: 'Remove note',
    confirmBeforeClear: { headline: 'Remove note?', confirmLabel: 'Remove note value' },
    addDisabled: false,
  },
} as const satisfies FormItem

describe('field presence deep tier', () => {
  it('covers text seed, clear, cancelled confirm, reset, remount, rapid toggle, and described-by', async () => {
    const user = userEvent.setup()

    function TextProbe() {
      const [mounted, setMounted] = useState(true)
      const form = useForm({ defaultValues: { note: '' } })
      return (
        <FormProvider {...form}>
          <DirtyFlag />
          <button type="button" onClick={() => form.reset({ note: '' })}>
            Reset note
          </button>
          <button type="button" onClick={() => setMounted((value) => !value)}>
            Toggle mount
          </button>
          {mounted ? <FormItems items={[textItem]} idPrefix="deep" /> : null}
        </FormProvider>
      )
    }

    render(<TextProbe />)
    expect(screen.queryByLabelText('Note')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Add note' }))
    const input = screen.getByLabelText('Note')
    expect(input).toHaveValue('')
    expect(input).toHaveAttribute('aria-describedby', 'deep-note-hint')
    expect(document.querySelectorAll('#deep-note-hint')).toHaveLength(1)

    await user.type(input, 'hello')
    await waitFor(() => expect(screen.getByTestId('dirty')).toHaveTextContent('true'))

    await user.click(screen.getByRole('button', { name: 'Remove note' }))
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.getByLabelText('Note')).toHaveValue('hello')

    await user.click(screen.getByRole('button', { name: 'Remove note' }))
    await user.click(screen.getByRole('button', { name: 'Remove note value' }))
    expect(screen.queryByLabelText('Note')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Add note' }))
    expect(screen.getByLabelText('Note')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Remove note' }))
    expect(screen.queryByLabelText('Note')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Add note' }))
    await user.click(screen.getByRole('button', { name: 'Reset note' }))
    await waitFor(() => expect(screen.queryByLabelText('Note')).not.toBeInTheDocument())

    await user.click(screen.getByRole('button', { name: 'Toggle mount' }))
    await user.click(screen.getByRole('button', { name: 'Toggle mount' }))
    expect(screen.getByRole('button', { name: 'Add note' })).toBeInTheDocument()
  })

  it('does not open a disabled text disclosure', async () => {
    const user = userEvent.setup()
    render(
      <Harness
        items={[
          {
            ...textItem,
            optionalDisclosure: { ...textItem.optionalDisclosure, addDisabled: true },
          },
        ]}
      />,
    )
    const add = screen.getByRole('button', { name: 'Add note' })
    expect(add).toBeDisabled()
    await user.click(add)
    expect(screen.queryByLabelText('Note')).not.toBeInTheDocument()
  })

  it('clears a stepper to undefined and keeps the control absent while collapsed', async () => {
    const user = userEvent.setup()

    function ValueProbe() {
      const { watch } = useFormContext()
      return <output data-testid="bonus">{JSON.stringify(watch('bonus') ?? null)}</output>
    }

    function StepperProbe() {
      const form = useForm({ defaultValues: { bonus: 4 } })
      return (
        <FormProvider {...form}>
          <ValueProbe />
          <FormItems
            idPrefix="deep"
            items={[
              {
                type: 'number',
                name: 'bonus',
                label: 'Bonus',
                control: 'stepper',
                emptySeed: 2,
                hint: { text: 'Whole numbers', position: 'below-control' },
                optionalDisclosure: {
                  intent: 'add',
                  addLabel: 'Add bonus',
                  removeLabel: 'Remove bonus',
                },
              },
            ]}
          />
        </FormProvider>
      )
    }

    render(<StepperProbe />)
    expect(screen.getByLabelText('Bonus')).toHaveAttribute('aria-describedby', 'deep-bonus-hint')
    await user.click(screen.getByRole('button', { name: 'Remove bonus' }))
    await waitFor(() => expect(screen.getByTestId('bonus')).toHaveTextContent('null'))
    expect(screen.queryByLabelText('Bonus')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Add bonus' }))
    expect(screen.getByLabelText('Bonus')).toBeInTheDocument()
  })

  it('clears a joined pair through the start controller and hides the control when collapsed', async () => {
    const user = userEvent.setup()

    function ValueProbe() {
      const { watch } = useFormContext()
      return <output data-testid="feet">{JSON.stringify(watch('range.feet') ?? null)}</output>
    }

    function PairProbe() {
      const form = useForm({ defaultValues: { range: { feet: '30' } } })
      return (
        <FormProvider {...form}>
          <ValueProbe />
          <FormItems
            idPrefix="deep"
            items={[
              {
                type: 'joinedPair',
                label: 'Range',
                hint: { text: 'Distance', position: 'below-control' },
                start: {
                  kind: 'select',
                  name: 'range.feet',
                  options: [{ value: '30', label: '30' }],
                  ariaLabel: 'Range feet',
                },
                end: { kind: 'label', text: 'ft.', ariaLabel: 'Range unit' },
                optionalDisclosure: {
                  intent: 'add',
                  addLabel: 'Add range',
                  removeLabel: 'Remove range',
                },
              },
            ]}
          />
        </FormProvider>
      )
    }

    render(<PairProbe />)
    expect(screen.getByLabelText('Range feet')).toHaveAttribute(
      'aria-describedby',
      'deep-range.feet-hint',
    )
    await user.click(screen.getByRole('button', { name: 'Remove range' }))
    await waitFor(() => expect(screen.getByTestId('feet')).toHaveTextContent('null'))
    expect(screen.queryByLabelText('Range feet')).not.toBeInTheDocument()
    expect(screen.queryByText('Distance')).not.toBeInTheDocument()
  })
})
