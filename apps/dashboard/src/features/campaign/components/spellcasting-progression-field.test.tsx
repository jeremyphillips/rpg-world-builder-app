import type { SlotProgression } from '@rpg/contracts'
import { render, screen } from '@testing-library/react'
import { FormProvider, useForm } from 'react-hook-form'
import { describe, expect, it } from 'vitest'
import { expectNoAxeViolations, itAxe } from '@rpg/ui/test-utils'

import { createCustomSlotProgression } from '../lib/rules/character-configuration/slot-progression-field.lib'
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
  itAxe('has no axe accessibility violations on the slot progressions list', async () => {
    const spellcasting = resolveSpellcastingProgressionFormState(undefined)
    const carryForwardCustom: Extract<SlotProgression, { kind: 'leveled' }> = {
      ...createCustomSlotProgression({
        id: 'custom:cf-axe',
        label: 'Carry axe demo',
        kind: 'leveled',
      }),
      rows: [{ level: 3, slots: [2] }],
    }

    const { container } = render(
      <SpellcastingProgressionFieldHarness
        defaultValues={{
          maxCharacterLevel: 20,
          extendedProgressionEnabled: false,
          slotProgressions: [...spellcasting.slotProgressions, carryForwardCustom],
        }}
      />,
    )

    expect(screen.getAllByRole('combobox', { name: 'Slot recovery' }).length).toBeGreaterThan(0)
    expect(screen.getByText('Carry axe demo')).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /Edit table for/ }).length).toBeGreaterThanOrEqual(
      3,
    )
    await expectNoAxeViolations(container)
  })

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

  it('mounts recovery selects and tail coverage captions on configured rows', () => {
    const spellcasting = resolveSpellcastingProgressionFormState(undefined)
    const carryForwardCustom: Extract<SlotProgression, { kind: 'leveled' }> = {
      ...createCustomSlotProgression({
        id: 'custom:cf-caption',
        label: 'Carry caption demo',
        kind: 'leveled',
      }),
      rows: [{ level: 3, slots: [2] }],
    }

    render(
      <SpellcastingProgressionFieldHarness
        defaultValues={{
          maxCharacterLevel: 20,
          extendedProgressionEnabled: false,
          slotProgressions: [...spellcasting.slotProgressions, carryForwardCustom],
        }}
      />,
    )

    expect(screen.getAllByRole('combobox', { name: 'Slot recovery' }).length).toBeGreaterThan(0)
    expect(screen.getByText('Levels 4–20 use level 3')).toBeInTheDocument()
  })
})
