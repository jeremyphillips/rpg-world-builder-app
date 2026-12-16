import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FormProvider, useForm } from 'react-hook-form'
import { describe, expect, it } from 'vitest'
import { FormItems } from '@rpg/ui/form'
import type { UseFormReturn } from 'react-hook-form'

import { monsterActionRechargeField } from '../../../../../lib/actions/detail-fields/monster-action-recharge-field'
import { MONSTER_LIMIT_RECHARGES_ON_LABEL } from '../../../../../lib/actions/detail-fields/monster-action-mechanic-labels'

type Values = {
  action?: {
    limitedUse?: { kind: 'recharge'; minRoll: number }
  }
}

function renderRecharge(
  presentation: 'included' | 'optional',
  defaultValues: Values,
  limitedUsePath = 'action.limitedUse',
) {
  const formRef: { current: UseFormReturn<Values> | null } = { current: null }

  function Harness() {
    const form = useForm<Values>({ defaultValues })
    formRef.current = form
    return (
      <FormProvider {...form}>
        <FormItems
          idPrefix="recharge"
          namePrefix="action"
          items={[monsterActionRechargeField(presentation, limitedUsePath)]}
        />
      </FormProvider>
    )
  }

  render(<Harness />)
  return formRef
}

function threshold() {
  return screen.getByRole('spinbutton', { name: MONSTER_LIMIT_RECHARGES_ON_LABEL })
}

describe('Monster action recharge control slot', () => {
  it('renders optional disclosure with a control slot that rejects invalid thresholds', async () => {
    const formRef = renderRecharge('optional', { action: {} })

    await userEvent.setup().click(screen.getByRole('button', { name: 'Add recharge' }))
    await waitFor(() => {
      expect(formRef.current?.getValues('action.limitedUse')).toEqual({
        kind: 'recharge',
        minRoll: 5,
      })
    })

    fireEvent.change(threshold(), { target: { value: '1' } })
    expect(formRef.current?.getValues('action.limitedUse')).toEqual({
      kind: 'recharge',
      minRoll: 5,
    })

    fireEvent.change(threshold(), { target: { value: '6' } })
    expect(formRef.current?.getValues('action.limitedUse')).toEqual({
      kind: 'recharge',
      minRoll: 6,
    })
  })

  it('renders included recharge with remove action and absent-key clear semantics', async () => {
    const user = userEvent.setup()
    const formRef = renderRecharge('included', {
      action: { limitedUse: { kind: 'recharge', minRoll: 5 } },
    })

    expect(threshold()).toHaveValue(5)
    expect(screen.queryByRole('button', { name: 'Add recharge' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Remove recharge' }))
    await waitFor(() => {
      expect(formRef.current?.getValues('action.limitedUse')).toBeUndefined()
    })
    expect(threshold()).toBeInTheDocument()
  })
})
