import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FormProvider, useForm } from 'react-hook-form'
import { describe, expect, it } from 'vitest'

import { FormItems } from '../../containers/form-items.client'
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

const turnLimitItem = {
  type: 'boolean',
  name: 'onceUntilNextTurn',
  label: 'Turn limit',
  shouldUnregister: false,
  optionalDisclosure: {
    intent: 'add',
    actionSubject: 'turn limit',
    addLabel: 'Add turn limit',
    removeLabel: 'Remove turn limit',
    openParticipation: 'copyOnly',
    absentValue: undefined,
    expandWhenPopulated: true,
    labeled: true,
    summary: {
      dependsOn: [],
      resolve: (_values, state) => (state.open ? 'Inherits: 3' : undefined),
    },
  },
} as const satisfies FormItem

describe('boolean optional disclosure FormField participation', () => {
  it('drives collapsed absent → open copy-only → removed absent without fabricated sr-only controls', async () => {
    const user = userEvent.setup()
    render(<Harness items={[turnLimitItem]} />)

    expect(screen.getByRole('button', { name: 'Add turn limit' })).toBeInTheDocument()
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
    expect(document.querySelector('[data-field-region-participation="interactive"]')).toBeNull()
    expect(document.querySelector('[data-field-region-participation="copy-only"]')).toBeNull()
    expect(document.querySelector('span.sr-only[aria-hidden]')).toBeNull()

    await user.click(screen.getByRole('button', { name: 'Add turn limit' }))

    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
    const summary = document.getElementById('test-onceUntilNextTurn-summary')
    expect(summary).toHaveTextContent('Inherits:')
    expect(summary?.querySelector('.ui-field-summary__value')).toHaveTextContent('3')
    expect(document.querySelector('[data-field-region-participation="copy-only"]')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Remove turn limit' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Remove turn limit' }))

    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
    expect(document.getElementById('test-onceUntilNextTurn-summary')).toBeNull()
    expect(document.querySelector('[data-field-region-participation="copy-only"]')).toBeNull()
    expect(document.querySelector('[data-field-region-participation="interactive"]')).toBeNull()
    expect(document.querySelector('span.sr-only[aria-hidden]')).toBeNull()
    expect(screen.getByRole('button', { name: 'Add turn limit' })).toBeInTheDocument()
  })
})
