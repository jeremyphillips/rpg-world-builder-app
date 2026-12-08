import { TELEPATHY_MILE_FEET } from '@rpg/contracts'
import { Form } from '@rpg/ui/form'
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { z } from 'zod'

import { telepathyJoinedPairField } from '../../../../lib/forms/fields/content-sense-range-form-fields'
import { buildMonsterTelepathyFormValueSyncs } from '../monster-telepathy-form-value-sync'

const schema = z.object({
  communication: z
    .object({
      telepathy: z.number().optional(),
      telepathyUnit: z.enum(['ft', 'mile']).optional(),
    })
    .optional(),
})

describe('monster telepathy joinedPair form', () => {
  it('renders hydrated mile feet as amount 1 with the mile unit selected', () => {
    render(
      <Form
        schema={schema}
        defaultValues={{
          communication: { telepathy: TELEPATHY_MILE_FEET, telepathyUnit: 'mile' },
        }}
        fields={[telepathyJoinedPairField({ label: 'Telepathy' })]}
        valueSyncs={buildMonsterTelepathyFormValueSyncs()}
        onSubmit={vi.fn()}
      />,
    )

    expect(screen.getByRole('combobox', { name: /range value/i })).toHaveTextContent('1')
    expect(screen.getByRole('combobox', { name: /range unit/i })).toHaveTextContent('mile')
  })

  it('shows an empty feet preset row when telepathy is unset', () => {
    render(
      <Form
        schema={schema}
        defaultValues={{ communication: { telepathyUnit: 'ft' } }}
        fields={[telepathyJoinedPairField({ label: 'Telepathy' })]}
        valueSyncs={buildMonsterTelepathyFormValueSyncs()}
        onSubmit={vi.fn()}
      />,
    )

    expect(screen.getByRole('combobox', { name: /range value/i })).toHaveTextContent('—')
    expect(screen.getByRole('combobox', { name: /range unit/i })).toHaveTextContent('ft.')
  })
})
