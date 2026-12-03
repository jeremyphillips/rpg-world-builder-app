import { beforeAll, describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen } from '@testing-library/react'
import { z } from 'zod'

import { Form } from '../../shells/form.client'
import type { FormItem } from '../../field-config'
import { submitAndExpectPayload } from '../../test-utils'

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

const schema = z.object({
  refinement: z.string().optional(),
  driver: z.string().optional(),
})

const fields: FormItem[] = [
  {
    type: 'textSuggestions',
    name: 'refinement',
    label: 'Refinement',
    placeholder: 'Enter refinement…',
    suggestions: {
      dependsOn: ['driver'],
      suggestionsWhen: (values) =>
        values.driver === 'inn' ? ['coaching inn', 'roadside inn'] : [],
    },
  },
  {
    type: 'text',
    name: 'driver',
    label: 'Driver',
  },
]

describe('Form textSuggestions field', () => {
  it('renders as a plain textbox with inline suggestion actions', () => {
    render(
      <Form
        schema={schema}
        fields={fields}
        defaultValues={{ driver: 'inn' }}
        onSubmit={() => {}}
      />,
    )

    expect(screen.getByRole('textbox', { name: 'Refinement' })).toBeInTheDocument()
    expect(screen.getByText('Recommended')).toBeInTheDocument()
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('submits free-text and exact suggestion-selected values', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()

    render(
      <Form
        schema={schema}
        fields={fields}
        defaultValues={{ driver: 'inn' }}
        onSubmit={onSubmit}
        footer={<button type="submit">Save</button>}
      />,
    )

    await user.click(screen.getByRole('checkbox', { name: 'Coaching inn' }))

    await submitAndExpectPayload(user, onSubmit, { refinement: 'coaching inn', driver: 'inn' })
  })

  it('inherits compact density for both the label and the input', () => {
    render(
      <Form
        schema={schema}
        fields={fields}
        density="compact"
        defaultValues={{ driver: '' }}
        onSubmit={() => {}}
      />,
    )

    expect(screen.getByText('Refinement').closest('label')).toHaveClass('ui-field-label')
    expect(
      screen.getByText('Refinement').closest('[data-field-presentation-size]'),
    ).toHaveAttribute('data-field-presentation-size', 'sm')
    expect(screen.getByRole('textbox', { name: 'Refinement' })).toHaveClass('ui-field-control--sm')
  })

  it('applies controlSizeOverride without changing the presentation label', () => {
    const overrideFields: FormItem[] = [
      {
        ...fields[0]!,
        controlSizeOverride: 'lg',
      },
    ]
    render(
      <Form
        schema={schema}
        fields={overrideFields}
        defaultValues={{ driver: '' }}
        onSubmit={() => {}}
      />,
    )

    expect(screen.getByText('Refinement').closest('label')).toHaveClass('ui-field-label')
    expect(
      screen.getByText('Refinement').closest('[data-field-presentation-size]'),
    ).toHaveAttribute('data-field-presentation-size', 'md')
    expect(screen.getByRole('textbox', { name: 'Refinement' })).toHaveClass('ui-field-control--lg')
  })
})
