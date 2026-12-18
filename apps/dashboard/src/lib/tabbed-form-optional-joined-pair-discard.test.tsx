/**
 * @vitest-environment jsdom
 */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { UseFormReturn } from 'react-hook-form'
import { z } from 'zod'
import { TabbedForm, useFormBodyUnsaved, type TabbedFormTab } from '@rpg/ui/form'

import { telepathyJoinedPairField } from '@/features/content/lib/forms/fields/content-sense-range-form-fields'
import { renderWithDataRouter } from './test-router'

const schema = z.object({
  name: z.string().min(1),
  communication: z
    .object({
      telepathy: z.number().optional(),
    })
    .optional(),
})

type Values = z.infer<typeof schema>

const tabs: TabbedFormTab[] = [
  {
    id: 'basics',
    label: 'Basics',
    fields: [{ type: 'text', name: 'name', label: 'Name', required: true }],
  },
  {
    id: 'senses',
    label: 'Senses',
    fields: [telepathyJoinedPairField({ label: 'Telepathy' })],
  },
]

const baseline: Values = { name: 'QA Swarm', communication: {} }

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

function BodyDirtyProbe() {
  const dirty = useFormBodyUnsaved()
  return <output data-testid="body-dirty" data-value={String(dirty)} />
}

function DiscardFooter({ form }: { form: UseFormReturn<Values> }) {
  return (
    <>
      <BodyDirtyProbe />
      <button type="button" onClick={() => form.reset()}>
        Discard
      </button>
    </>
  )
}

function renderTelepathyTabbedForm(defaultValues: Values = baseline) {
  return renderWithDataRouter([
    {
      path: '/',
      element: (
        <TabbedForm<Values>
          schema={schema}
          tabs={tabs}
          defaultValues={defaultValues}
          onSubmit={vi.fn()}
          footer={(form) => <DiscardFooter form={form} />}
        />
      ),
    },
  ])
}

function bodyDirty() {
  return screen.getByTestId('body-dirty').getAttribute('data-value')
}

async function chooseFeetPreset(user: ReturnType<typeof userEvent.setup>, feet: number) {
  await user.click(screen.getByRole('button', { name: 'Senses' }))
  const trigger = screen.getByRole('combobox', { name: /range value/i })
  await user.click(trigger)
  const listbox = await screen.findByRole('listbox')
  await user.click(within(listbox).getByRole('option', { name: String(feet) }))
}

async function clearTelepathyRange(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: 'Senses' }))
  const trigger = screen.getByRole('combobox', { name: /range value/i })
  await user.click(trigger)
  const listbox = await screen.findByRole('listbox')
  await user.click(within(listbox).getByRole('option', { name: '—' }))
}

describe('TabbedForm optional clearable joined-pair discard', () => {
  it('starts clean with communication {} while the senses tab stays inactive', async () => {
    renderTelepathyTabbedForm()
    await waitFor(() => expect(bodyDirty()).toBe('false'))
  })

  it('marks body dirty after a basics edit and returns clean after discard', async () => {
    const user = userEvent.setup()
    renderTelepathyTabbedForm()

    await waitFor(() => expect(bodyDirty()).toBe('false'))
    const name = screen.getByRole('textbox', { name: 'Name' })
    await user.clear(name)
    await user.type(name, 'Edited')
    await waitFor(() => expect(bodyDirty()).toBe('true'))

    await user.click(screen.getByRole('button', { name: 'Discard' }))
    await waitFor(() => expect(bodyDirty()).toBe('false'))
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('QA Swarm')
  })

  it('stays dirty after intentionally clearing a populated telepathy range until discard', async () => {
    const user = userEvent.setup()
    renderTelepathyTabbedForm({ name: 'QA Swarm', communication: { telepathy: 60 } })

    await waitFor(() => expect(bodyDirty()).toBe('false'))
    await clearTelepathyRange(user)
    await waitFor(() => expect(bodyDirty()).toBe('true'))

    await user.click(screen.getByRole('button', { name: 'Discard' }))
    await waitFor(() => expect(bodyDirty()).toBe('false'))
  })

  it('does not phantom-dirty after visiting senses then discarding a basics-only edit', async () => {
    const user = userEvent.setup()
    renderTelepathyTabbedForm()

    await waitFor(() => expect(bodyDirty()).toBe('false'))
    await user.click(screen.getByRole('button', { name: 'Senses' }))
    await waitFor(() =>
      expect(screen.getByRole('combobox', { name: /range value/i })).toBeInTheDocument(),
    )
    await waitFor(() => expect(bodyDirty()).toBe('false'))

    await user.click(screen.getByRole('button', { name: 'Basics' }))
    const name = screen.getByRole('textbox', { name: 'Name' })
    await user.clear(name)
    await user.type(name, 'Edited')
    await waitFor(() => expect(bodyDirty()).toBe('true'))

    await user.click(screen.getByRole('button', { name: 'Discard' }))
    await waitFor(() => expect(bodyDirty()).toBe('false'))
  })

  it('marks dirty when telepathy changes and restores clean on discard', async () => {
    const user = userEvent.setup()
    renderTelepathyTabbedForm()

    await chooseFeetPreset(user, 60)
    await waitFor(() => expect(bodyDirty()).toBe('true'))

    await user.click(screen.getByRole('button', { name: 'Discard' }))
    await waitFor(() => expect(bodyDirty()).toBe('false'))
  })
})
