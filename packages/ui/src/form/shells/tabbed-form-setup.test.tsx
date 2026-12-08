import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { z } from 'zod'

import type { FormItem } from '../field-config'
import { Form } from './form.client'
import {
  FORM_RHF_SHOULD_UNREGISTER,
  TABBED_FORM_RHF_SHOULD_UNREGISTER,
} from './form-rhf-registration-policy.lib'
import type { TabbedFormTab } from './tabbed-form-panels.lib'
import { TabbedForm } from './tabbed-form.client'
import { useTabbedFormSetup } from './tabbed-form-setup.client'

const conditionalSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  hasNickname: z.boolean(),
  nickname: z.string().optional(),
})

const conditionalFields: FormItem[] = [
  { type: 'text', name: 'name', label: 'Name' },
  { type: 'switch', name: 'hasNickname', label: 'Has a nickname' },
  {
    type: 'text',
    name: 'nickname',
    label: 'Nickname',
    visibility: {
      dependsOn: ['hasNickname'],
      visibleWhen: (values) => values.hasNickname === true,
    },
  },
]

describe('tabbed form RHF registration policy', () => {
  it('documents opposite shouldUnregister defaults for Form and TabbedForm', () => {
    expect(FORM_RHF_SHOULD_UNREGISTER).toBe(true)
    expect(TABBED_FORM_RHF_SHOULD_UNREGISTER).toBe(false)
  })

  it('omits shouldUnregister on useTabbedFormSetup (RHF default retention)', () => {
    const schema = z.object({ name: z.string() })
    const tabs: TabbedFormTab[] = [
      { id: 'main', label: 'Main', fields: [{ type: 'text', name: 'name', label: 'Name' }] },
    ]
    const { result } = renderHook(() =>
      useTabbedFormSetup({ schema, tabs, defaultValues: { name: 'Seed' } }),
    )
    const shouldUnregister = (
      result.current.form.control._options as { shouldUnregister?: boolean }
    ).shouldUnregister
    expect(shouldUnregister).not.toBe(FORM_RHF_SHOULD_UNREGISTER)
    expect(shouldUnregister ?? TABBED_FORM_RHF_SHOULD_UNREGISTER).toBe(
      TABBED_FORM_RHF_SHOULD_UNREGISTER,
    )
  })
})

describe('TabbedForm setup registration contract', () => {
  it('retains hidden conditional values in getValues when the control unmounts', async () => {
    const user = userEvent.setup()
    render(
      <TabbedForm<z.infer<typeof conditionalSchema>>
        schema={conditionalSchema}
        tabs={[{ id: 'main', label: 'Main', fields: conditionalFields }]}
        defaultValues={{ name: 'A', hasNickname: true, nickname: 'Z' }}
        onSubmit={vi.fn()}
        footer={(form) => (
          <output data-testid="tabbed-values">{JSON.stringify(form.getValues())}</output>
        )}
      />,
    )
    expect(screen.getByLabelText('Nickname')).toBeInTheDocument()
    await user.click(screen.getByRole('switch', { name: 'Has a nickname' }))
    await waitFor(() => expect(screen.queryByLabelText('Nickname')).not.toBeInTheDocument())
    await waitFor(() =>
      expect(screen.getByTestId('tabbed-values')).toHaveTextContent(
        JSON.stringify({ name: 'A', hasNickname: false, nickname: 'Z' }),
      ),
    )
  })

  it('clears hidden conditional values from getValues on Form when the control unmounts', async () => {
    const user = userEvent.setup()
    render(
      <Form<z.infer<typeof conditionalSchema>>
        schema={conditionalSchema}
        fields={conditionalFields}
        defaultValues={{ name: 'A', hasNickname: true, nickname: 'Z' }}
        onSubmit={vi.fn()}
        footer={(form) => (
          <output data-testid="form-values">{JSON.stringify(form.getValues())}</output>
        )}
      />,
    )
    await user.click(screen.getByRole('switch', { name: 'Has a nickname' }))
    await waitFor(() => expect(screen.queryByLabelText('Nickname')).not.toBeInTheDocument())
    await waitFor(() =>
      expect(screen.getByTestId('form-values')).toHaveTextContent(
        JSON.stringify({ name: 'A', hasNickname: false }),
      ),
    )
  })

  it('still omits hidden fields from the TabbedForm submit payload via the resolver', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(
      <TabbedForm<z.infer<typeof conditionalSchema>>
        schema={conditionalSchema}
        tabs={[{ id: 'main', label: 'Main', fields: conditionalFields }]}
        defaultValues={{ name: 'A', hasNickname: true, nickname: 'Z' }}
        onSubmit={onSubmit}
        footer={(form) => (
          <>
            <button type="button" onClick={() => form.reset({ name: 'A', hasNickname: false })}>
              Reset
            </button>
            <button type="submit">Save</button>
          </>
        )}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Reset' }))
    await user.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalled())
    expect(onSubmit.mock.calls[0]![0]).toEqual({ name: 'A', hasNickname: false })
  })

  it('keeps inactive tab field values registered while hidden', async () => {
    const user = userEvent.setup()
    const schema = z.object({
      tabA: z.object({ name: z.string().min(1) }),
      tabB: z.object({ note: z.string().optional() }),
    })
    const tabs: TabbedFormTab[] = [
      {
        id: 'a',
        label: 'A',
        fields: [{ type: 'text', name: 'tabA.name', label: 'Name' }],
      },
      {
        id: 'b',
        label: 'B',
        fields: [{ type: 'text', name: 'tabB.note', label: 'Note' }],
      },
    ]
    const onSubmit = vi.fn()
    render(
      <TabbedForm<z.infer<typeof schema>>
        schema={schema}
        tabs={tabs}
        defaultValues={{ tabA: { name: 'Alpha' }, tabB: { note: 'hidden-note' } }}
        onSubmit={onSubmit}
        footer={<button type="submit">Save</button>}
      />,
    )
    await user.clear(screen.getByLabelText('Name'))
    await user.type(screen.getByLabelText('Name'), 'Beta')
    await user.click(screen.getByRole('button', { name: 'B' }))
    expect(screen.getByLabelText('Note')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalled())
    expect(onSubmit.mock.calls[0]![0]).toEqual({
      tabA: { name: 'Beta' },
      tabB: { note: 'hidden-note' },
    })
  })
})
