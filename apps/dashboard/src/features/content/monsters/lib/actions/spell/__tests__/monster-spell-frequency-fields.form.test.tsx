import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FormItems } from '@rpg/ui/form'
import { FormProvider, useForm } from 'react-hook-form'
import { beforeAll, describe, expect, it } from 'vitest'

import { monsterSpellFrequencyGroupItems } from '../monster-spell-frequency-fields'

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

function Harness({
  defaultValues,
  namePrefix = 'spell',
  onReady,
}: {
  defaultValues: Record<string, unknown>
  namePrefix?: string
  onReady?: (getValues: () => Record<string, unknown>) => void
}) {
  const form = useForm<Record<string, unknown>>({ defaultValues })
  onReady?.(() => form.getValues())
  return (
    <FormProvider {...form}>
      <FormItems
        idPrefix="spell-frequency"
        namePrefix={namePrefix}
        items={[
          {
            kind: 'slot',
            composition: 'group',
            name: 'frequency',
            boundNames: ['limitedUse'],
            items: monsterSpellFrequencyGroupItems(),
          },
        ]}
      />
    </FormProvider>
  )
}

describe('monsterSpellFrequencyGroupItems', () => {
  it('names the control Frequency and does not write a limit on mount', () => {
    let read: (() => Record<string, unknown>) | undefined
    render(<Harness defaultValues={{ spell: {} }} onReady={(getValues) => (read = getValues)} />)
    expect(screen.getByRole('combobox', { name: 'Frequency' })).toHaveTextContent('At will')
    expect(screen.getByText('Frequency')).toBeVisible()
    expect(read?.().spell).toEqual({})
  })

  it('shows a stored recharge in the complete menu and replaces it only when chosen', async () => {
    const user = userEvent.setup()
    let read: (() => Record<string, unknown>) | undefined
    const recharge = { kind: 'recharge', minRoll: 5 }
    render(
      <Harness
        defaultValues={{ spell: { limitedUse: recharge } }}
        onReady={(getValues) => (read = getValues)}
      />,
    )
    expect(screen.getByRole('combobox', { name: 'Frequency' })).not.toHaveTextContent('At will')
    expect(read?.().spell).toEqual({ limitedUse: recharge })
    await user.click(screen.getByRole('combobox', { name: 'Frequency' }))
    await user.click(screen.getByRole('option', { name: 'At will' }))
    expect(read?.().spell).toEqual({ limitedUse: undefined })
  })

  it('disables the menu and shows the shared pool when the spell has no limit', () => {
    render(
      <Harness
        defaultValues={{
          spell: {},
          limitedUse: {
            kind: 'uses',
            count: { kind: 'fixed', value: 3 },
            recovery: { minimumRest: 'long' },
          },
        }}
      />,
    )
    const frequency = screen.getByRole('combobox', { name: 'Frequency' })
    expect(frequency).toBeDisabled()
    expect(frequency).toHaveTextContent('3/Day shared')
  })

  it('renders incomplete repair fields for a partial limit object', async () => {
    const user = userEvent.setup()
    let read: (() => Record<string, unknown>) | undefined
    render(
      <Harness
        defaultValues={{ spell: { limitedUse: { kind: 'recharge' } } }}
        onReady={(getValues) => (read = getValues)}
      />,
    )
    expect(screen.getByRole('combobox', { name: 'Limit' })).toBeInTheDocument()
    expect(screen.getByRole('spinbutton', { name: 'Recharges on' })).toBeInTheDocument()
    await user.click(screen.getByRole('combobox', { name: 'Limit' }))
    await user.click(screen.getByRole('option', { name: 'At will' }))
    expect(read?.().spell).toEqual({ limitedUse: undefined })
  })
})
