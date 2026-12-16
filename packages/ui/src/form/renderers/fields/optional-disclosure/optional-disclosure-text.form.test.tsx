import { describe, expect, it } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FormProvider, useForm, useFormContext } from 'react-hook-form'

import { FormItems } from '../../../containers/form-items.client'
import type { FormItem } from '../../../field-config'
import { optionalDisclosureHintId } from '../../../../components/field/anatomy/optional-disclosure-open-feedback.lib'

function TextDisclosureHarness({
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

const textDisclosureItem = {
  type: 'text',
  name: 'note',
  label: 'Note',
  optionalDisclosure: {
    intent: 'add',
    addLabel: 'Add note',
    removeLabel: 'Remove note',
  },
} as const satisfies FormItem

describe('FormItems text optionalDisclosure (pilot adapters)', () => {
  it('opens on add without seeding a value', async () => {
    const user = userEvent.setup()
    render(<TextDisclosureHarness items={[textDisclosureItem]} />)

    await user.click(screen.getByRole('button', { name: 'Add note' }))

    expect(screen.getByLabelText('Note')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Remove note' })).toBeInTheDocument()
  })

  it('clears populated text to an empty string on remove', async () => {
    const user = userEvent.setup()

    function ValueProbe() {
      const { watch } = useFormContext()
      return <output data-testid="value">{JSON.stringify(watch('note') ?? null)}</output>
    }

    function Harness() {
      const form = useForm({ defaultValues: { note: 'hello' } })
      return (
        <FormProvider {...form}>
          <ValueProbe />
          <FormItems items={[textDisclosureItem]} idPrefix="test" />
        </FormProvider>
      )
    }

    render(<Harness />)
    await user.click(screen.getByRole('button', { name: 'Remove note' }))

    await waitFor(() => {
      expect(screen.getByTestId('value').textContent).toBe('""')
    })
    expect(screen.getByRole('button', { name: 'Add note' })).toBeInTheDocument()
  })

  it('associates below-control hints with the disclosure message track when open', async () => {
    const user = userEvent.setup()
    render(
      <TextDisclosureHarness
        items={[
          {
            ...textDisclosureItem,
            hint: { text: 'Keep it short', position: 'below-control' },
          },
        ]}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Add note' }))

    const hintId = optionalDisclosureHintId('test-note')
    expect(screen.getByText('Keep it short')).toHaveAttribute('id', hintId)
    expect(screen.getByLabelText('Note')).toHaveAttribute('aria-describedby', hintId)
  })
})
