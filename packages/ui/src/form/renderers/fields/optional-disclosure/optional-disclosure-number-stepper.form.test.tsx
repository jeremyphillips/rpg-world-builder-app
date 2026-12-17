import { describe, expect, it } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FormProvider, useForm, useFormContext } from 'react-hook-form'

import { FormItems } from '../../../containers/form-items.client'
import type { FormItem } from '../../../field-config'
import { optionalDisclosureHintId } from '../../../../components/field/anatomy/optional-disclosure-open-feedback.lib'

function NumberStepperDisclosureHarness({
  items,
  defaultValues = {},
}: {
  items: FormItem[]
  defaultValues?: Record<string, unknown>
}) {
  const form = useForm({ defaultValues })
  return (
    <FormProvider {...form}>
      <FormItems items={items} idPrefix="test" />
    </FormProvider>
  )
}

const numberStepperDisclosureItem = {
  type: 'number',
  name: 'bonus',
  label: 'Bonus',
  control: 'stepper',
  emptySeed: 2,
  optionalDisclosure: {
    intent: 'add',
    addLabel: 'Add bonus',
    removeLabel: 'Remove bonus',
  },
} as const satisfies FormItem

describe('FormItems number stepper optionalDisclosure', () => {
  it('seeds a value when opened from add', async () => {
    const user = userEvent.setup()

    function ValueProbe() {
      const { watch } = useFormContext()
      return <output data-testid="value">{JSON.stringify(watch('bonus') ?? null)}</output>
    }

    function Harness() {
      const form = useForm({ defaultValues: {} })
      return (
        <FormProvider {...form}>
          <ValueProbe />
          <FormItems items={[numberStepperDisclosureItem]} idPrefix="test" />
        </FormProvider>
      )
    }

    render(<Harness />)

    await user.click(screen.getByRole('button', { name: 'Add bonus' }))

    expect(screen.getByRole('spinbutton')).toHaveValue(2)
    await waitFor(() => {
      expect(screen.getByTestId('value').textContent).toBe('2')
    })
  })

  it('clears a populated stepper to undefined on remove', async () => {
    const user = userEvent.setup()

    function ValueProbe() {
      const { watch } = useFormContext()
      return <output data-testid="value">{JSON.stringify(watch('bonus') ?? null)}</output>
    }

    function Harness() {
      const form = useForm({ defaultValues: { bonus: 4 } })
      return (
        <FormProvider {...form}>
          <ValueProbe />
          <FormItems items={[numberStepperDisclosureItem]} idPrefix="test" />
        </FormProvider>
      )
    }

    render(<Harness />)

    expect(screen.getByRole('spinbutton')).toHaveValue(4)
    await user.click(screen.getByRole('button', { name: 'Remove bonus' }))

    await waitFor(() => {
      expect(screen.getByTestId('value').textContent).toBe('null')
    })
    expect(screen.getByRole('button', { name: 'Add bonus' })).toBeInTheDocument()
  })

  it('associates below-control hints with the disclosure message track when open', async () => {
    const user = userEvent.setup()
    render(
      <NumberStepperDisclosureHarness
        items={[
          {
            ...numberStepperDisclosureItem,
            hint: { text: 'Pick a small bonus', position: 'below-control' },
          },
        ]}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Add bonus' }))

    const hintId = optionalDisclosureHintId('test-bonus')
    expect(screen.getByText('Pick a small bonus')).toHaveAttribute('id', hintId)
    expect(screen.getByRole('spinbutton')).toHaveAttribute('aria-describedby', hintId)
  })
})
