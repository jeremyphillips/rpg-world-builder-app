import { DEFAULT_FIXED_SAVE_DC, SAVE_DC_MAX, SAVE_DC_MIN } from '@rpg/contracts'
import { Form } from '@rpg/ui/form'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { z } from 'zod'

import { fixedSaveDcField } from './fixed-save-dc-field'
import { saveAbilityField } from './save-ability-field'
import {
  SAVING_THROW_ABILITY_HINT,
  SAVING_THROW_ABILITY_LABEL,
  SAVING_THROW_FIXED_DC_LABEL,
} from './saving-throw-field-copy'

const hostSchema = z.object({
  customSave: z.object({
    saveAbility: z.string().optional(),
    dc: z.number().optional(),
  }),
})

describe('save authoring atomic field groups', () => {
  it('composes save ability and fixed DC with caller paths and shared copy', () => {
    const abilityField = saveAbilityField({ name: 'customSave.saveAbility' })
    const dcField = fixedSaveDcField({ name: 'customSave.dc' })

    expect(abilityField.label).toBe(SAVING_THROW_ABILITY_LABEL)
    expect(abilityField.hint).toBe(SAVING_THROW_ABILITY_HINT)
    expect(dcField.label).toBe(SAVING_THROW_FIXED_DC_LABEL)
    expect(dcField.type).toBe('number')
    if (dcField.type !== 'number') throw new Error('expected number field')
    expect(dcField.min).toBe(SAVE_DC_MIN)
    expect(dcField.max).toBe(SAVE_DC_MAX)
    expect(dcField.defaultValue).toBe(DEFAULT_FIXED_SAVE_DC)

    render(
      <Form
        schema={hostSchema}
        fields={[abilityField, dcField]}
        defaultValues={{ customSave: { saveAbility: 'dex', dc: DEFAULT_FIXED_SAVE_DC } }}
        onSubmit={() => undefined}
      />,
    )

    expect(screen.getByRole('combobox', { name: SAVING_THROW_ABILITY_LABEL })).toHaveTextContent(
      'Dexterity',
    )
    expect(screen.getByRole('spinbutton', { name: SAVING_THROW_FIXED_DC_LABEL })).toHaveValue(
      DEFAULT_FIXED_SAVE_DC,
    )
  })
})
