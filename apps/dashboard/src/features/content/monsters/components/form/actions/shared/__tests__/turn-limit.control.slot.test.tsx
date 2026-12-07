import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FormProvider, useForm } from 'react-hook-form'
import { beforeAll, describe, expect, it } from 'vitest'
import { FormItems } from '@rpg/ui/form'
import type { UseFormReturn } from 'react-hook-form'

import {
  MONSTER_TURN_LIMIT_LABEL,
  MONSTER_TURN_LIMIT_OPTION_LABEL,
} from '../../../../../lib/actions/list/monster-action-list-labels'
import { monsterActionTurnLimitField } from '../../../../../lib/actions/detail-fields/monster-action-turn-limit-fields'

beforeAll(() => {
  if (!HTMLElement.prototype.hasPointerCapture) {
    HTMLElement.prototype.hasPointerCapture = () => false
    HTMLElement.prototype.setPointerCapture = () => {}
    HTMLElement.prototype.releasePointerCapture = () => {}
  }
})

type Values = {
  action?: {
    onceUntilNextTurn?: true
  }
}

function renderTurnLimit(defaultValues: Values) {
  const formRef: { current: UseFormReturn<Values> | null } = { current: null }

  function Harness() {
    const form = useForm<Values>({ defaultValues })
    formRef.current = form
    return (
      <FormProvider {...form}>
        <FormItems
          idPrefix="turn-limit"
          namePrefix="action"
          items={[monsterActionTurnLimitField()]}
        />
      </FormProvider>
    )
  }

  render(<Harness />)
  return formRef
}

function turnLimitCheckbox() {
  return screen.getByRole('checkbox', { name: MONSTER_TURN_LIMIT_LABEL })
}

describe('Monster action turn limit control slot', () => {
  it('renders as a control slot with heading hint and absent-key semantics', async () => {
    const formRef = renderTurnLimit({ action: {} })

    expect(turnLimitCheckbox()).not.toBeChecked()
    expect(screen.getByText(MONSTER_TURN_LIMIT_OPTION_LABEL)).toBeTruthy()
    expect(formRef.current?.getValues('action.onceUntilNextTurn')).toBeUndefined()

    const user = userEvent.setup()
    await user.click(turnLimitCheckbox())

    await waitFor(() => {
      expect(turnLimitCheckbox()).toBeChecked()
      expect(formRef.current?.getValues('action.onceUntilNextTurn')).toBe(true)
    })

    await user.click(turnLimitCheckbox())

    await waitFor(() => {
      expect(turnLimitCheckbox()).not.toBeChecked()
      expect(formRef.current?.getValues('action.onceUntilNextTurn')).toBeUndefined()
    })
    expect(formRef.current?.getValues('action.onceUntilNextTurn')).not.toBe(false)
  })

  it('loads checked when the saved value is true', () => {
    const formRef = renderTurnLimit({ action: { onceUntilNextTurn: true } })

    expect(turnLimitCheckbox()).toBeChecked()
    expect(formRef.current?.getValues('action.onceUntilNextTurn')).toBe(true)
  })
})
