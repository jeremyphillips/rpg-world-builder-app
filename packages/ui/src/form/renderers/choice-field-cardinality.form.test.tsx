import { beforeAll, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { z } from 'zod'

import { type FormItem } from '../field-config'
import { Form } from '../shells/form.client'
import { submitAndExpectPayload } from '../test-utils'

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

const damageOptions = [
  { value: 'piercing', label: 'Piercing' },
  { value: 'fire', label: 'Fire' },
]

describe('choice field cardinality', () => {
  it('keeps single-select combobox values as scalar strings', async () => {
    const user = userEvent.setup()
    const schema = z.object({ damageTypeId: z.string() })
    const fields: FormItem[] = [
      {
        type: 'combobox',
        name: 'damageTypeId',
        label: 'Damage type',
        multiple: false,
        required: true,
        options: damageOptions,
      },
    ]
    const onSubmit = vi.fn()
    render(
      <Form
        schema={schema}
        fields={fields}
        defaultValues={{ damageTypeId: ['piercing', 'acid'] }}
        onSubmit={onSubmit}
        footer={<button type="submit">Save</button>}
      />,
    )

    await submitAndExpectPayload(user, onSubmit, { damageTypeId: 'piercing' })
  })

  it('round-trips multi-select combobox values as string arrays', async () => {
    const user = userEvent.setup()
    const schema = z.object({ interruptedByDamageTypes: z.array(z.string()) })
    const fields: FormItem[] = [
      {
        type: 'combobox',
        name: 'interruptedByDamageTypes',
        label: 'Interrupting damage types',
        multiple: true,
        options: damageOptions,
      },
    ]
    const onSubmit = vi.fn()
    render(
      <Form
        schema={schema}
        fields={fields}
        defaultValues={{ interruptedByDamageTypes: ['acid', 0, 'fire'] }}
        onSubmit={onSubmit}
        footer={<button type="submit">Save</button>}
      />,
    )

    await user.click(screen.getByRole('combobox', { name: 'Interrupting damage types' }))
    await user.click(screen.getByRole('option', { name: 'Piercing' }))
    await submitAndExpectPayload(user, onSubmit, {
      interruptedByDamageTypes: ['acid', 'fire', 'piercing'],
    })
  })

  it('coerces multi-select chips to string arrays on mount and submit', async () => {
    const user = userEvent.setup()
    const schema = z.object({ relationships: z.array(z.string()).min(1) })
    const fields: FormItem[] = [
      {
        type: 'chips',
        name: 'relationships',
        label: 'Grapple relationships',
        multiple: true,
        required: true,
        options: [
          { value: 'grappling', label: 'Grappling' },
          { value: 'grappled-by', label: 'Grappled by' },
        ],
      },
    ]
    const onSubmit = vi.fn()
    render(
      <Form
        schema={schema}
        fields={fields}
        defaultValues={{ relationships: ['grappling', null, 'grappled-by'] }}
        onSubmit={onSubmit}
        footer={<button type="submit">Save</button>}
      />,
    )

    await submitAndExpectPayload(user, onSubmit, {
      relationships: ['grappling', 'grappled-by'],
    })
  })
})
