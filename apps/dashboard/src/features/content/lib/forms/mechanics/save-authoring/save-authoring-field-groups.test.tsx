import {
  ABILITY_CALCULATION_PROFICIENCY_DEFAULT,
  CREATURE_AUTHORING_DC_MODES,
  DEFAULT_FIXED_SAVE_DC,
  SAVE_DC_MAX,
  SAVE_DC_MIN,
  SAVE_METHOD_DC_SOURCE_KIND_IDS,
  getSaveMethodDcSourceKindLabel,
} from '@rpg/contracts'
import { FormItems, type DependentConfig } from '@rpg/ui/form'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FormProvider, useForm } from 'react-hook-form'
import { beforeAll, describe, expect, it } from 'vitest'

import { abilityReferenceSelectOptions } from './ability-reference/ability-reference-select-options'
import { buildSaveMethodDcSourceKindOptions } from './ability-reference/ability-source-kind-field'
import { buildAbilitySelectOptions } from './save-ability-field'
import { fixedSaveDcField } from './fixed-save-dc-field'
import { saveAbilityField } from './save-ability-field'
import {
  SAVING_THROW_ABILITY_HINT,
  SAVING_THROW_ABILITY_LABEL,
  SAVING_THROW_FIXED_DC_LABEL,
} from './saving-throw-field-copy'
import { saveDcSourceFields } from './save-dc-source-fields'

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
  })

  it('narrows creature save DC modes to fixed and ability-based', () => {
    expect(CREATURE_AUTHORING_DC_MODES).toEqual(['fixed', 'ability'])
    const options = buildSaveMethodDcSourceKindOptions(CREATURE_AUTHORING_DC_MODES)
    expect(options).toEqual([
      { value: 'fixed', label: 'Fixed' },
      { value: 'ability', label: 'Ability-based' },
    ])
    expect(SAVE_METHOD_DC_SOURCE_KIND_IDS.map(getSaveMethodDcSourceKindLabel)).toEqual([
      'Fixed',
      'Ability-based',
      'Caster',
    ])
    const abilityOptions = buildAbilitySelectOptions()
    expect(abilityOptions.length).toBeGreaterThan(0)
    expect(new Set(abilityOptions.map((option) => option.value)).size).toBe(abilityOptions.length)
  })

  it('composes save DC source fields with reference and proficiency slots', () => {
    const fields = saveDcSourceFields({
      methodPrefix: 'method',
      currentActionId: 'breath',
      abilityReferencePolicy: 'ability-and-shared-casting',
    })
    const dependent = fields[0] as DependentConfig
    expect(dependent.kind).toBe('dependent')
    const controller = dependent.controller
    expect(controller).toMatchObject({
      type: 'select',
      name: 'method.dcSource.kind',
      assignOnValueChange: {
        siblingName: 'method.dcSource.proficient',
        whenValue: 'ability',
        assignValue: ABILITY_CALCULATION_PROFICIENCY_DEFAULT,
        skipWhenSiblingIsBoolean: true,
      },
    })
    const referenceSlot = (
      dependent.dependents.fields as Array<{ kind: string; name: string }>
    ).find((field) => field.kind === 'slot' && field.name === 'method.dcSource.reference')
    expect(referenceSlot).toMatchObject({ boundNames: ['method.dcSource.reference'] })
    const proficientSlot = (
      dependent.dependents.fields as Array<{ kind: string; name: string }>
    ).find((field) => field.kind === 'slot' && field.name === 'method.dcSource.proficient')
    expect(proficientSlot).toMatchObject({ boundNames: ['method.dcSource.proficient'] })
  })

  it('omits shared casting groups for ability-only save DC policy', () => {
    const options = abilityReferenceSelectOptions({
      layout: 'save-dc',
      policy: 'ability-save-dc',
      referencePolicy: 'ability-only',
      facts: { abilityScores: { con: 14, str: 10, dex: 10, int: 10, wis: 10, cha: 10 } },
      formValues: { actions: [], bonusActions: [], reactions: [] },
      currentActionId: '',
    })
    const share = options.find((group) => 'label' in group && group.label.includes('another'))
    expect(share).toBeUndefined()
  })

  it('writes proficiency through disclosure controls', async () => {
    const user = userEvent.setup()
    function Host() {
      const form = useForm({
        defaultValues: { method: { dcSource: { kind: 'ability', proficient: false } } },
      })
      return (
        <FormProvider {...form}>
          <FormItems
            items={saveDcSourceFields({
              methodPrefix: 'method',
              currentActionId: '',
              abilityReferencePolicy: 'ability-and-shared-casting',
            })}
            idPrefix="probe"
          />
        </FormProvider>
      )
    }
    render(<Host />)
    await user.click(screen.getByRole('button', { name: 'Include proficiency bonus' }))
    expect(screen.getByRole('button', { name: 'Remove proficiency bonus' })).toBeInTheDocument()
  })
})
