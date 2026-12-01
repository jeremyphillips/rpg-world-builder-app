import {
  ABILITY_SOURCE_PROFICIENCY_DEFAULT,
  DEFAULT_FIXED_SAVE_DC,
  SAVE_DC_MAX,
  SAVE_DC_MIN,
  SAVE_METHOD_DC_SOURCE_KIND_IDS,
  getSaveMethodDcSourceKindLabel,
} from '@rpg/contracts'
import {
  Form,
  FormItems,
  collectActiveFormItemBindings,
  findFormItemBindingConflict,
  type DependentConfig,
} from '@rpg/ui/form'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useEffect } from 'react'
import { FormProvider, useForm, type UseFormReturn } from 'react-hook-form'
import { beforeAll, describe, expect, it } from 'vitest'
import { z } from 'zod'

import { abilitySourceKindDependent } from './ability-source-dependent-field'
import {
  abilitySourceKindField,
  buildComputedAbilitySourceKindOptions,
} from './ability-source-kind-field'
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

const dcSourceProbeSchema = z.object({
  dcSource: z
    .object({
      kind: z.enum(['ability', 'spellcasting']).optional(),
      ability: z.string().optional(),
      proficient: z.boolean().optional(),
    })
    .optional(),
})

type DcSourceProbeValues = z.infer<typeof dcSourceProbeSchema>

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

function DcSourceKindProbe({
  formRef,
}: {
  formRef: { current: UseFormReturn<DcSourceProbeValues> | null }
}) {
  const form = useForm<DcSourceProbeValues>({ defaultValues: {}, shouldUnregister: true })
  useEffect(() => {
    formRef.current = form
  })
  const items = [
    abilitySourceKindDependent({
      source: { prefix: 'dcSource', role: 'save-dc' },
      context: { kind: 'challenge-rating' },
      casting: { currentActionId: '' },
      controllerLabel: 'DC source',
      abilityField: { label: 'DC ability', required: true },
      abilityFields: [
        {
          type: 'switch',
          name: 'dcSource.proficient',
          label: 'Include proficiency in DC',
        },
      ],
      renderCastingAbility: () => null,
    }),
  ]
  return (
    <FormProvider {...form}>
      <FormItems items={items} idPrefix="probe" />
    </FormProvider>
  )
}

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
      source: { prefix: 'dcSource', role: 'save-dc' },
      context: { kind: 'challenge-rating' },
      casting: { currentActionId: '' },
      controllerLabel: 'DC source',
      required: { controller: true },
      abilityField: { label: 'DC ability', required: true },
      abilityFields: [
        {
          type: 'switch',
          name: 'dcSource.proficient',
          label: 'Include proficiency in DC',
        },
      ],
      renderCastingAbility: () => null,
    }) as DependentConfig

    expect(dependent.kind).toBe('dependent')
    const controller = dependent.controller
    expect(controller).toMatchObject({
      type: 'select',
      name: 'dcSource.kind',
      label: 'DC source',
      assignOnValueChange: {
        siblingName: 'dcSource.proficient',
        whenValue: 'ability',
        assignValue: true,
        skipWhenSiblingIsBoolean: true,
      },
    })
    if (!('options' in controller) || !Array.isArray(controller.options)) {
      throw new Error('expected select controller options')
    }
    expect(controller.options).toEqual(buildComputedAbilitySourceKindOptions())
    const abilityPreviewSlot = dependent.dependents.fields.find(
      (field) => field.kind === 'slot' && field.name === 'dcSource.ability',
    )
    expect(abilityPreviewSlot).toMatchObject({ boundNames: ['dcSource.ability'] })

    const proficiencyPersist = dependent.dependents.fields.find(
      (field) => field.kind === 'slot' && field.name === 'dcSource.__proficiencyPersist',
    )
    expect(proficiencyPersist).toMatchObject({ boundNames: ['dcSource.proficient'] })

    const proficiencySwitch = dependent.dependents.fields.find(
      (field) => field.kind === 'slot' && field.name === 'dcSource.proficient',
    )
    expect(proficiencySwitch?.boundNames).toBeUndefined()

    const abilityOptions = buildAbilitySelectOptions()
    expect(abilityOptions.length).toBeGreaterThan(0)
    expect(new Set(abilityOptions.map((option) => option.value)).size).toBe(abilityOptions.length)
    expect(SAVE_METHOD_DC_SOURCE_KIND_IDS.map(getSaveMethodDcSourceKindLabel)).toEqual([
      'Fixed',
      'Ability-based',
      'Spellcasting',
      'Caster',
    ])
  })

  it('does not duplicate dcSource.proficient bindings when the ability branch is active', () => {
    const dependent = abilitySourceKindDependent({
      source: { prefix: 'dcSource', role: 'save-dc' },
      context: { kind: 'challenge-rating' },
      casting: { currentActionId: 'breath' },
      controllerLabel: 'DC source',
      abilityFields: [
        {
          type: 'switch',
          name: 'dcSource.proficient',
          label: 'Include proficiency in DC',
        },
      ],
      renderCastingAbility: () => null,
    })
    const values = {
      actions: [{}, {}, { dcSource: { kind: 'ability' } }],
    }
    const bindings = collectActiveFormItemBindings([dependent], values, 'actions.2')
    expect(findFormItemBindingConflict(bindings)).toBeUndefined()
    expect(
      bindings.filter((binding) => binding.path === 'actions.2.dcSource.proficient'),
    ).toHaveLength(1)
  })

  it('passes assignOnValueChange through segmented ability-source kind controls', () => {
    expect(
      abilitySourceKindField({
        name: 'bonusSource.kind',
        label: 'Attack bonus',
        variant: 'segmentedControl',
        assignOnValueChange: {
          siblingName: 'bonusSource.proficient',
          whenValue: 'ability',
          assignValue: ABILITY_SOURCE_PROFICIENCY_DEFAULT,
          skipWhenSiblingIsBoolean: true,
        },
      }),
    ).toMatchObject({
      type: 'segmentedControl',
      assignOnValueChange: {
        siblingName: 'bonusSource.proficient',
        whenValue: 'ability',
        assignValue: ABILITY_SOURCE_PROFICIENCY_DEFAULT,
        skipWhenSiblingIsBoolean: true,
      },
    })
  })

  it('keeps explicit proficiency false across a spellcasting detour', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<DcSourceProbeValues> | null } = { current: null }
    render(<DcSourceKindProbe formRef={formRef} />)

    await user.click(screen.getByRole('combobox', { name: 'DC source' }))
    await user.click(screen.getByRole('option', { name: 'Ability-based' }))
    expect(formRef.current?.getValues('dcSource.proficient')).toBe(true)

    await user.click(screen.getByRole('switch', { name: 'Include proficiency in DC' }))
    expect(formRef.current?.getValues('dcSource.proficient')).toBe(false)

    await user.click(screen.getByRole('combobox', { name: 'DC source' }))
    await user.click(screen.getByRole('option', { name: 'Spellcasting-based' }))
    expect(formRef.current?.getValues('dcSource.proficient')).toBe(false)

    await user.click(screen.getByRole('combobox', { name: 'DC source' }))
    await user.click(screen.getByRole('option', { name: 'Ability-based' }))
    expect(formRef.current?.getValues('dcSource.proficient')).toBe(false)
    expect(screen.getByRole('switch', { name: 'Include proficiency in DC' })).not.toBeChecked()
  })
})
