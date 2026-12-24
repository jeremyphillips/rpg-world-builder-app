import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FormProvider, useForm } from 'react-hook-form'
import { beforeAll, describe, expect, it } from 'vitest'
import { z } from 'zod'
import { FormItems } from '@rpg/ui/form'
import type { UseFormReturn } from 'react-hook-form'

import { normalizeMonsterFormValues } from '../../../../../lib/form/normalize-monster-form-values'
import { resolveMonsterCreateDefaultValues } from '../../../../../lib/form/monster-form-values'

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

function renderTurnLimit(defaultValues: Values, options?: { showReset?: boolean }) {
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
        {options?.showReset ? (
          <button type="button" onClick={() => form.reset()}>
            Reset
          </button>
        ) : null}
      </FormProvider>
    )
  }

  render(<Harness />)
  return formRef
}

describe('Monster action turn limit copy-only presence', () => {
  it('adds and removes turn limit without checkbox or false writes', async () => {
    const formRef = renderTurnLimit({ action: {} })
    const user = userEvent.setup()

    expect(screen.queryByRole('checkbox')).toBeNull()
    expect(formRef.current?.getValues('action.onceUntilNextTurn')).toBeUndefined()

    await user.click(screen.getByRole('button', { name: 'Add turn limit' }))

    await waitFor(() => {
      expect(screen.getByText(MONSTER_TURN_LIMIT_OPTION_LABEL)).toBeTruthy()
      expect(formRef.current?.getValues('action.onceUntilNextTurn')).toBe(true)
    })

    await user.click(screen.getByRole('button', { name: 'Remove turn limit' }))

    await waitFor(() => {
      expect(formRef.current?.getValues('action.onceUntilNextTurn')).toBeUndefined()
      expect(formRef.current?.getValues('action.onceUntilNextTurn')).not.toBe(false)
      expect(formRef.current?.formState.isDirty).toBe(false)
    })
  })

  it('opens with caption when saved value is true', () => {
    renderTurnLimit({ action: { onceUntilNextTurn: true } })

    expect(screen.queryByRole('checkbox')).toBeNull()
    expect(screen.getByText(MONSTER_TURN_LIMIT_LABEL)).toBeTruthy()
    expect(screen.getByText(MONSTER_TURN_LIMIT_OPTION_LABEL)).toBeTruthy()
  })

  it('accepts only true or absent under z.literal(true).optional()', () => {
    const schema = z.object({
      onceUntilNextTurn: z.literal(true).optional(),
    })
    expect(schema.parse({})).toEqual({})
    expect(schema.parse({ onceUntilNextTurn: true })).toEqual({ onceUntilNextTurn: true })
    expect(() => schema.parse({ onceUntilNextTurn: false })).toThrow()
  })

  it('reset restores the absent default after add and remove', async () => {
    const user = userEvent.setup()
    const formRef = renderTurnLimit({ action: {} }, { showReset: true })

    await user.click(screen.getByRole('button', { name: 'Add turn limit' }))
    await waitFor(() => expect(formRef.current?.getValues('action.onceUntilNextTurn')).toBe(true))

    await user.click(screen.getByRole('button', { name: 'Remove turn limit' }))
    await waitFor(() =>
      expect(formRef.current?.getValues('action.onceUntilNextTurn')).toBeUndefined(),
    )

    await user.click(screen.getByRole('button', { name: 'Reset' }))
    await waitFor(() => {
      expect(formRef.current?.getValues('action.onceUntilNextTurn')).toBeUndefined()
      expect(formRef.current?.formState.isDirty).toBe(false)
    })
  })

  it('omits the turn-limit key when normalizing an absent draft value', () => {
    const values = resolveMonsterCreateDefaultValues()
    values.actions = [{ kind: 'attack', name: 'Bite', onceUntilNextTurn: undefined } as never]
    const normalized = normalizeMonsterFormValues(values, { intent: 'draft', mode: 'create' })
    expect((normalized.actions as Record<string, unknown>[])[0]).not.toHaveProperty(
      'onceUntilNextTurn',
    )
  })
})
