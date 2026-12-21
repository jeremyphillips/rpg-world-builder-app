import { render, screen } from '@testing-library/react'
import { FormProvider, useForm } from 'react-hook-form'
import { describe, expect, it } from 'vitest'

import { resolveSpellcastingProgressionFormState } from '../lib/rules/character-configuration/spellcasting-progression-form-values'
import { SpellcastingProgressionField } from './spellcasting-progression-field'

function SpellcastingProgressionFieldHarness({
  defaultValues,
}: {
  defaultValues: {
    maxCharacterLevel: number
    extendedProgressionEnabled: boolean
    extendedMaxLevel?: number
    extendedTierName?: string
    slotProgressions: ReturnType<typeof resolveSpellcastingProgressionFormState>['slotProgressions']
  }
}) {
  const form = useForm({ defaultValues, shouldUnregister: true })

  return (
    <FormProvider {...form}>
      <SpellcastingProgressionField />
    </FormProvider>
  )
}

describe('SpellcastingProgressionField', () => {
  it('lists seeded slot progressions only', () => {
    const spellcasting = resolveSpellcastingProgressionFormState(undefined)

    render(
      <SpellcastingProgressionFieldHarness
        defaultValues={{
          maxCharacterLevel: 20,
          extendedProgressionEnabled: false,
          ...spellcasting,
        }}
      />,
    )

    expect(screen.getAllByRole('button', { name: 'Add progression' })).toHaveLength(1)
    expect(screen.getByText('Full caster')).toBeInTheDocument()
    expect(screen.getByText('Half caster')).toBeInTheDocument()
    expect(screen.getByText('Pact Magic')).toBeInTheDocument()
    expect(screen.getAllByText('By spell level')).toHaveLength(2)
    expect(screen.getByText('One shared spell level')).toBeInTheDocument()
    expect(screen.queryByText('Leveled')).not.toBeInTheDocument()
    expect(screen.queryByText('Pact')).not.toBeInTheDocument()
    expect(screen.queryByText('Bard spellcasting')).not.toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /Edit table for/ })).toHaveLength(3)
  })
})
