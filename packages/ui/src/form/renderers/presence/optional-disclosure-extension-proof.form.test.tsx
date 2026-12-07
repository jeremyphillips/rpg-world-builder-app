import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FormProvider, useForm } from 'react-hook-form'

import { FormItems } from '../../containers/form-items.client'
import type { FormItem } from '../../field-config'

/**
 * Extension proof (FC-P6-02): a compatible text control variant (`inputType: 'tel'`)
 * with optionalDisclosure uses production FieldRenderer → fieldRenderers → family binder
 * write port only — no disclosure-specific renderer module.
 */
const telOptionalItem = {
  type: 'text',
  name: 'contactPhone',
  label: 'Contact phone',
  inputType: 'tel',
  optionalDisclosure: {
    intent: 'add',
    addLabel: 'Add phone',
    removeLabel: 'Remove phone',
  },
} as const satisfies FormItem

function Harness({ items }: { items: FormItem[] }) {
  const form = useForm()
  return (
    <FormProvider {...form}>
      <FormItems items={items} idPrefix="ext-proof" />
    </FormProvider>
  )
}

describe('optional disclosure extension proof (production path)', () => {
  it('opens a tel text field through the canonical adapter registry', async () => {
    const user = userEvent.setup()
    render(<Harness items={[telOptionalItem]} />)
    await user.click(screen.getByRole('button', { name: 'Add phone' }))
    const input = screen.getByLabelText('Contact phone')
    expect(input).toHaveAttribute('type', 'tel')
  })
})
