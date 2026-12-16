import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FormProvider, useForm } from 'react-hook-form'

import { FormItems } from '../../../containers/form-items.client'
import type { FormItem } from '../../../field-config'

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
      <FormItems items={items} idPrefix="test" />
    </FormProvider>
  )
}

const booleanDisclosureItem = {
  type: 'boolean',
  name: 'proficient',
  label: 'Proficiency bonus',
  hint: { text: 'Adds +3 to DC.', position: 'below-control' },
  shouldUnregister: false,
  optionalDisclosure: {
    intent: 'add',
    addLabel: 'Include proficiency bonus',
    removeLabel: 'Remove proficiency bonus',
    expandWhenPopulated: true,
  },
} as const satisfies FormItem

describe('FormItems boolean optionalDisclosure', () => {
  it('renders below-control hints in the message region when open', async () => {
    const user = userEvent.setup()
    render(<Harness items={[booleanDisclosureItem]} defaultValues={{ proficient: true }} />)

    expect(screen.getByRole('button', { name: 'Remove proficiency bonus' })).toBeInTheDocument()
    const hint = screen.getByText('Adds +3 to DC.')
    expect(hint.closest('[data-field-message-region]')).not.toBeNull()
    await user.click(screen.getByRole('button', { name: 'Remove proficiency bonus' }))
    expect(screen.queryByText('Adds +3 to DC.')).not.toBeInTheDocument()
  })
})
