import { describe, expect, it } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FormProvider, useForm, useFormContext } from 'react-hook-form'

import { FormItems } from '../../../containers/form-items.client'
import type { FormItem } from '../../../field-config'
import { optionalDisclosureHintId } from '../../../../components/field/anatomy/optional-disclosure-open-feedback.lib'

function TextareaDisclosureHarness({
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

const textareaDisclosureItem = {
  type: 'textarea',
  name: 'notes',
  label: 'Notes',
  optionalDisclosure: {
    intent: 'add',
    addLabel: 'Add notes',
    removeLabel: 'Remove notes',
  },
} as const satisfies FormItem

describe('FormItems textarea optionalDisclosure (canonical adapters)', () => {
  it('opens on add without seeding a value', async () => {
    const user = userEvent.setup()
    render(<TextareaDisclosureHarness items={[textareaDisclosureItem]} />)

    await user.click(screen.getByRole('button', { name: 'Add notes' }))

    expect(screen.getByLabelText('Notes')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Remove notes' })).toBeInTheDocument()
  })

  it('clears populated textarea to an empty string on remove', async () => {
    const user = userEvent.setup()

    function ValueProbe() {
      const { watch } = useFormContext()
      return <output data-testid="value">{JSON.stringify(watch('notes') ?? null)}</output>
    }

    function Harness() {
      const form = useForm({ defaultValues: { notes: 'hello' } })
      return (
        <FormProvider {...form}>
          <ValueProbe />
          <FormItems items={[textareaDisclosureItem]} idPrefix="test" />
        </FormProvider>
      )
    }

    render(<Harness />)
    await user.click(screen.getByRole('button', { name: 'Remove notes' }))

    await waitFor(() => {
      expect(screen.getByTestId('value').textContent).toBe('""')
    })
    expect(screen.getByRole('button', { name: 'Add notes' })).toBeInTheDocument()
  })

  it('associates below-control hints with the disclosure message track when open', async () => {
    const user = userEvent.setup()
    render(
      <TextareaDisclosureHarness
        items={[
          {
            ...textareaDisclosureItem,
            hint: { text: 'Keep it brief', position: 'below-control' },
          },
        ]}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Add notes' }))

    const hintId = optionalDisclosureHintId('test-notes')
    expect(screen.getByText('Keep it brief')).toHaveAttribute('id', hintId)
    expect(screen.getByLabelText('Notes')).toHaveAttribute('aria-describedby', hintId)
  })
})
