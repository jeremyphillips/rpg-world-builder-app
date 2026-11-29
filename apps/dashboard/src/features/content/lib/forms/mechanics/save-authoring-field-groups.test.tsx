import { DEFAULT_FIXED_SAVE_DC, SAVE_DC_MAX, SAVE_DC_MIN } from '@rpg/contracts'
import { Form } from '@rpg/ui/form'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { z } from 'zod'

import { SAVING_THROW_DC_SOURCE_KIND_IDS, getSavingThrowDcSourceKindLabel } from '@rpg/contracts'

import { abilitySourceKindDependent } from './ability-source-dependent-field'
import { buildComputedAbilitySourceKindOptions } from './ability-source-kind-field'
import { buildAbilitySelectOptions } from './save-ability-field'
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

  it('composes computed ability-source kind and ability without monster modules', () => {
    const kindOptions = buildComputedAbilitySourceKindOptions()
    expect(kindOptions).toEqual([
      { value: 'ability', label: 'Ability-based' },
      { value: 'spellcasting', label: 'Spellcasting-based' },
    ])

    const dependent = abilitySourceKindDependent({
      sourceFieldPrefix: 'dcSource',
      controllerLabel: 'DC source',
      required: { controller: true },
      abilityFields: [
        saveAbilityField({ name: 'dcSource.ability', label: 'DC ability', required: true }),
      ],
      renderCastingAbility: () => null,
    })

    expect(dependent.kind).toBe('dependent')
    if (dependent.kind !== 'dependent') throw new Error('expected dependent form item')
    const controller = dependent.controller
    expect(controller).toMatchObject({ type: 'select', name: 'dcSource.kind', label: 'DC source' })
    if (!('options' in controller) || !Array.isArray(controller.options)) {
      throw new Error('expected select controller options')
    }
    expect(controller.options).toEqual(buildComputedAbilitySourceKindOptions())

    const abilityOptions = buildAbilitySelectOptions()
    expect(abilityOptions.length).toBeGreaterThan(0)
    expect(new Set(abilityOptions.map((option) => option.value)).size).toBe(abilityOptions.length)
    expect(SAVING_THROW_DC_SOURCE_KIND_IDS.map(getSavingThrowDcSourceKindLabel)).toEqual([
      'Fixed',
      'Spellcasting',
    ])
  })
})
