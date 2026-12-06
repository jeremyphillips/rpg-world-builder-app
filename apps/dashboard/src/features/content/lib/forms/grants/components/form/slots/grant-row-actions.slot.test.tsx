/** @vitest-environment jsdom */
import { type GrantGroups } from '@rpg/contracts'
import { TabbedForm } from '@rpg/ui/form'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { z } from 'zod'

import { persistedGrantGroupField } from '../../../persisted-grant-fields'
import { persistedGrantGroupsFormSchema } from '../../../persisted-grant-form-schema'

const common = { kind: 'languages' as const, id: 'common', languageIds: ['common'] }
const elvish = { kind: 'languages' as const, id: 'elvish', languageIds: ['elvish'] }
const levels = [{ grants: [common] }, { unlock: { level: 3 }, grants: [elvish] }]

function renderForm(onSubmit: (values: { grantGroups: GrantGroups }) => void) {
  return render(
    <TabbedForm
      schema={z.object({ grantGroups: persistedGrantGroupsFormSchema })}
      tabs={[{ id: 'grants', label: 'Grants', fields: [persistedGrantGroupField({})] }]}
      defaultValues={{ grantGroups: levels }}
      onSubmit={async (values) => {
        onSubmit(values)
      }}
      footer={<button type="submit">Save grants</button>}
    />,
  )
}

it('duplicates with a fresh ID and leaves the source payload unchanged', async () => {
  const user = userEvent.setup()
  const onSubmit = vi.fn()
  renderForm(onSubmit)
  await user.click(screen.getAllByRole('button', { name: 'Grant actions' })[0]!)
  await user.click(screen.getByText('Duplicate grant'))
  await user.click(screen.getByRole('button', { name: 'Save grants' }))
  await waitFor(() => expect(onSubmit).toHaveBeenCalled())
  const groups = onSubmit.mock.calls[0]?.[0]?.grantGroups
  expect(groups).toEqual([
    { grants: [common, { ...common, id: expect.stringMatching(/^grt_/) }] },
    levels[1],
  ])
})

it('moves with the same ID and payload and removes an emptied source group', async () => {
  const user = userEvent.setup()
  const onSubmit = vi.fn()
  renderForm(onSubmit)
  await user.click(screen.getAllByRole('button', { name: 'Grant actions' })[0]!)
  await user.click(screen.getByText('Move to level 3'))
  await user.click(screen.getByRole('button', { name: 'Save grants' }))
  await waitFor(() => expect(onSubmit).toHaveBeenCalled())
  expect(onSubmit.mock.calls[0]?.[0]?.grantGroups).toEqual([
    { unlock: { level: 3 }, grants: [elvish, common] },
  ])
})

it('duplicates a group at an unused unlock with independent grant IDs', async () => {
  const user = userEvent.setup()
  const onSubmit = vi.fn()
  renderForm(onSubmit)
  await user.click(screen.getByRole('button', { name: 'Add grant group' }))
  await user.click(screen.getByText('Duplicate grants when gained'))
  await user.click(screen.getByRole('button', { name: 'Save grants' }))
  await waitFor(() => expect(onSubmit).toHaveBeenCalled())
  expect(onSubmit.mock.calls[0]?.[0]?.grantGroups).toEqual([
    levels[0],
    { unlock: { level: 1 }, grants: [{ ...common, id: expect.stringMatching(/^grt_/) }] },
    levels[1],
  ])
})

it('disables duplicate and move when the grant row is incomplete', async () => {
  const user = userEvent.setup()
  const onSubmit = vi.fn()
  render(
    <TabbedForm
      schema={z.object({ grantGroups: persistedGrantGroupsFormSchema })}
      tabs={[{ id: 'grants', label: 'Grants', fields: [persistedGrantGroupField({})] }]}
      defaultValues={{
        grantGroups: [{ grants: [{ kind: 'sense', id: 'incomplete-sense', type: 'darkvision' }] }],
      }}
      onSubmit={async (values) => {
        onSubmit(values)
      }}
      footer={<button type="submit">Save grants</button>}
    />,
  )

  await user.click(screen.getByRole('button', { name: 'Grant actions' }))
  const duplicate = screen.getByRole('menuitem', { name: /Duplicate grant/i })
  expect(duplicate).toHaveAttribute('aria-disabled', 'true')
  await user.click(duplicate)
  expect(onSubmit).not.toHaveBeenCalled()

  expect(
    screen.getAllByText(
      'Complete this grant before duplicating or moving it to another unlock group.',
    ).length,
  ).toBeGreaterThan(0)
})

it('removes an emptied group when its only grant is removed', async () => {
  const user = userEvent.setup()
  const onSubmit = vi.fn()
  renderForm(onSubmit)
  const commonGrant = screen.getByRole('group', { name: /Character knows Common/i })
  await user.click(within(commonGrant).getByRole('button', { name: /^remove grants/i }))
  await user.click(screen.getByRole('button', { name: 'Save grants' }))
  await waitFor(() => expect(onSubmit).toHaveBeenCalled())
  expect(onSubmit.mock.calls[0]?.[0]?.grantGroups).toEqual([levels[1]])
})
