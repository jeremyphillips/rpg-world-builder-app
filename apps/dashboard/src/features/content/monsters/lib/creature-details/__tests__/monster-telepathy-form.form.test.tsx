import { getMonsterBySlug } from '@rpg/catalog/monsters'
import { TELEPATHY_MILE_FEET } from '@rpg/contracts'
import { Form } from '@rpg/ui/form'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import type { UseFormReturn } from 'react-hook-form'
import { z } from 'zod'

import { telepathyJoinedPairField } from '../../../../lib/forms/fields/content-sense-range-form-fields'
import { normalizeMonsterFormValues } from '../../form/normalize-monster-form-values'
import {
  buildMonsterInput,
  monsterToFormValues,
  resolveMonsterCreateDefaultValues,
  type MonsterFormValues,
} from '../../form/monster-form-values'

const schema = z.object({
  communication: z
    .object({
      telepathy: z.number().optional(),
    })
    .optional(),
})

const telepathyFields = [telepathyJoinedPairField({ label: 'Telepathy' })]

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

function TelepathyProbe({ form }: { form: UseFormReturn<Record<string, unknown>> }) {
  return (
    <>
      <output data-testid="telepathy-communication">
        {JSON.stringify(form.watch('communication') ?? null)}
      </output>
      <output data-testid="telepathy-dirty">{String(form.formState.isDirty)}</output>
      <button type="button" onClick={() => form.reset()}>
        Reset telepathy
      </button>
    </>
  )
}

function rangeValueCombobox() {
  return screen.getByRole('combobox', { name: /range value/i })
}

function rangeUnitCombobox() {
  return screen.getByRole('combobox', { name: /range unit/i })
}

async function chooseUnit(user: ReturnType<typeof userEvent.setup>, label: string | RegExp) {
  const trigger = rangeUnitCombobox()
  await user.click(trigger)
  const listbox = await screen.findByRole('listbox')
  await user.click(within(listbox).getByRole('option', { name: label }))
}

async function chooseFeetPreset(user: ReturnType<typeof userEvent.setup>, feet: number) {
  const trigger = rangeValueCombobox()
  await user.click(trigger)
  const listbox = await screen.findByRole('listbox')
  await user.click(within(listbox).getByRole('option', { name: String(feet) }))
}

function communicationFromProbe() {
  return JSON.parse(screen.getByTestId('telepathy-communication').textContent ?? 'null') as {
    telepathy?: number
    telepathyUnit?: string
  } | null
}

describe('monster telepathy joinedPair form', () => {
  it('renders hydrated mile feet as amount 1 with the mile unit selected', () => {
    render(
      <Form
        schema={schema}
        defaultValues={{
          communication: { telepathy: TELEPATHY_MILE_FEET },
        }}
        fields={telepathyFields}
        onSubmit={vi.fn()}
      />,
    )

    expect(rangeValueCombobox()).toHaveTextContent('1')
    expect(rangeUnitCombobox()).toHaveTextContent('mile')
  })

  it('shows an empty feet preset row when telepathy is unset', () => {
    render(
      <Form
        schema={schema}
        defaultValues={{ communication: {} }}
        fields={telepathyFields}
        onSubmit={vi.fn()}
      />,
    )

    expect(rangeValueCombobox()).toHaveTextContent('—')
    expect(rangeUnitCombobox()).toHaveTextContent('ft.')
  })

  it('derives the mile unit when persisted mile feet hydrate without a unit draft', async () => {
    const user = userEvent.setup()
    render(
      <Form
        schema={schema}
        defaultValues={{ communication: { telepathy: TELEPATHY_MILE_FEET } }}
        fields={telepathyFields}
        onSubmit={vi.fn()}
        header={(form) => <TelepathyProbe form={form} />}
      />,
    )

    expect(communicationFromProbe()).toEqual({ telepathy: TELEPATHY_MILE_FEET })
    expect(rangeUnitCombobox()).toHaveTextContent('mile')

    await chooseUnit(user, /ft/)
    await waitFor(() => {
      expect(communicationFromProbe()).toEqual({})
    })
  })

  it('sets mile feet when the unit switches to mile', async () => {
    const user = userEvent.setup()
    render(
      <Form
        schema={schema}
        defaultValues={{ communication: { telepathy: 60 } }}
        fields={telepathyFields}
        onSubmit={vi.fn()}
        header={(form) => <TelepathyProbe form={form} />}
      />,
    )

    await chooseUnit(user, 'mile')

    await waitFor(() => {
      expect(communicationFromProbe()).toEqual({ telepathy: TELEPATHY_MILE_FEET })
      expect(rangeValueCombobox()).toHaveTextContent('1')
    })
  })

  it('marks telepathy dirty when the range changes', async () => {
    const user = userEvent.setup()
    render(
      <Form
        schema={schema}
        defaultValues={{ communication: {} }}
        fields={telepathyFields}
        onSubmit={vi.fn()}
        header={(form) => <TelepathyProbe form={form} />}
      />,
    )

    await chooseFeetPreset(user, 60)

    await waitFor(() => {
      expect(screen.getByTestId('telepathy-dirty')).toHaveTextContent('true')
      expect(communicationFromProbe()).toEqual({ telepathy: 60 })
    })
  })

  it('restores default communication and unit presentation on reset', async () => {
    const user = userEvent.setup()
    render(
      <Form
        schema={schema}
        defaultValues={{ communication: {} }}
        fields={telepathyFields}
        onSubmit={vi.fn()}
        header={(form) => <TelepathyProbe form={form} />}
      />,
    )

    await chooseFeetPreset(user, 120)
    await waitFor(() => expect(communicationFromProbe()).toEqual({ telepathy: 120 }))

    await chooseUnit(user, 'mile')
    await waitFor(() => {
      expect(communicationFromProbe()).toEqual({ telepathy: TELEPATHY_MILE_FEET })
      expect(rangeUnitCombobox()).toHaveTextContent('mile')
    })

    await user.click(screen.getByRole('button', { name: 'Reset telepathy' }))

    await waitFor(() => {
      expect(communicationFromProbe()).toEqual({})
      expect(communicationFromProbe()).not.toHaveProperty('telepathyUnit')
      expect(rangeValueCombobox()).toHaveTextContent('—')
      expect(rangeUnitCombobox()).toHaveTextContent('ft.')
    })
  })

  it('publishes without a telepathyUnit key', async () => {
    const user = userEvent.setup()
    render(
      <Form
        schema={schema}
        defaultValues={{ communication: {} }}
        fields={telepathyFields}
        onSubmit={vi.fn()}
        header={(form) => <TelepathyProbe form={form} />}
      />,
    )

    await chooseFeetPreset(user, 120)
    await waitFor(() => expect(communicationFromProbe()).toEqual({ telepathy: 120 }))

    const values = resolveMonsterCreateDefaultValues()
    values.name = 'telepathy-test'
    values.communication = (communicationFromProbe() ?? {}) as MonsterFormValues['communication']

    const normalized = normalizeMonsterFormValues(values, { intent: 'publish', mode: 'create' })
    expect(normalized.communication).toEqual({ telepathy: 120 })
    expect(normalized.communication).not.toHaveProperty('telepathyUnit')

    const input = buildMonsterInput(
      {
        ...values,
        communication: normalized.communication as MonsterFormValues['communication'],
      },
      undefined,
      'draft',
    )
    expect(input.communication).toEqual({ telepathy: 120 })
    expect(input.communication).not.toHaveProperty('telepathyUnit')
  })

  it('rejects non-preset telepathy on publish', () => {
    const values = resolveMonsterCreateDefaultValues()
    values.name = 'telepathy-test'
    values.communication = { telepathy: 15 }
    expect(() => buildMonsterInput(values, undefined, 'publish')).toThrow()
  })

  it('hydrates monster entity mile feet without seeding telepathyUnit on form values', () => {
    const seed = getMonsterBySlug('srd-cc-5.2.1', 'kobold-warrior')
    const values = monsterToFormValues({
      ...seed,
      communication: { telepathy: TELEPATHY_MILE_FEET },
    })
    expect(values.communication).toEqual({ telepathy: TELEPATHY_MILE_FEET })
    expect(values.communication).not.toHaveProperty('telepathyUnit')
  })
})
