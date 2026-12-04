/**
 * @vitest-environment jsdom
 */
import { useEffect } from 'react'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useController, FormProvider, useForm, type UseFormReturn } from 'react-hook-form'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  AREA_GEOMETRY_DISTANCE_FEET,
  AREA_GEOMETRY_SHAPE_ENTRIES,
  AREA_GEOMETRY_SHAPES,
  savingThrowResolutionDraftSchema,
} from '@rpg/contracts'
import { ZodError } from 'zod'

import { buildSeedDamageTypeVocabulary } from '@/features/vocabulary'

import type { ContentFormCtx } from '../../../../../lib/forms/registry/content-form-registry'
import { buildMonsterInput } from '../../../../lib/form/monster-form-values'
import { monsterFormTestValues } from '../../../../lib/form/__tests__/fixtures/monster-form-test-values'
import type { MonsterFormValues } from '../../../../lib/form/monster-form-values'
import { MonsterActionSections } from '../action-sections'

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

const ctx = {
  entityCatalogLayer: 'homebrew',
  equipmentCatalogStatus: 'ready',
  equipmentCatalogById: new Map(),
  damageTypeVocabulary: buildSeedDamageTypeVocabulary(),
  rulesetId: 'srd-cc-5.2.1',
} as ContentFormCtx

const RETAINED_FORM_PATHS = [
  'name',
  'sizes',
  'creatureType',
  'alignment',
  'abilityScores',
  'armorClass',
  'hitPoints',
  'movement',
  'senses',
  'communication',
  'proficiencies',
  'weaponProficiencyMode',
  'defenses',
  'equipment',
  'traits',
  'challengeRating',
] as const

function RetainedMonsterPath({ name }: { name: (typeof RETAINED_FORM_PATHS)[number] }) {
  useController({ name, shouldUnregister: false })
  return null
}

const saveAction = {
  id: 'breath',
  kind: 'save' as const,
  name: 'Fire Breath',
  resolution: savingThrowResolutionDraftSchema.parse({
    selectionMode: 'targets' as const,
    method: {
      kind: 'saving-throw' as const,
      ability: 'dex' as const,
      dcSource: { kind: 'ability' as const, ability: 'dex' as const, proficient: true },
    },
    effects: [],
    outcomes: [
      { result: 'failed-save' as const, effects: [] },
      { result: 'successful-save' as const, effects: [] },
    ],
  }),
}

function Host({ formRef }: { formRef: { current: UseFormReturn<MonsterFormValues> | null } }) {
  const form = useForm<MonsterFormValues>({
    shouldUnregister: true,
    defaultValues: monsterFormTestValues({
      name: 'Dragon',
      actions: [saveAction],
    }),
  })
  useEffect(() => {
    formRef.current = form
  })
  return (
    <FormProvider {...form}>
      {RETAINED_FORM_PATHS.map((name) => (
        <RetainedMonsterPath key={name} name={name} />
      ))}
      <MonsterActionSections ctx={ctx} />
    </FormProvider>
  )
}

async function chooseShape(user: ReturnType<typeof userEvent.setup>, label: string) {
  await user.click(screen.getByRole('combobox', { name: 'Shape' }))
  await user.click(within(document.body).getByRole('option', { name: label }))
}

async function chooseAreaDistance(
  user: ReturnType<typeof userEvent.setup>,
  dimensionLabel: string,
  feet: number,
) {
  const control = screen.getByRole('combobox', { name: `${dimensionLabel} value` })
  await user.click(control)
  await user.click(within(document.body).getByRole('option', { name: String(feet) }))
}

function publishIssuePaths(values: MonsterFormValues): string[] {
  try {
    buildMonsterInput(values, undefined, 'publish')
    return []
  } catch (error) {
    if (error instanceof ZodError) return error.issues.map((issue) => issue.path.join('.'))
    throw error
  }
}

describe('monster save area preview', () => {
  it('survives every shape before dimensions exist, then publishes only a complete area', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    render(<Host formRef={formRef} />)

    expect(screen.queryByRole('combobox', { name: 'Shape' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Area from self' }))
    expect(screen.getByRole('combobox', { name: 'Shape' })).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: /^Area from self$/i })).not.toBeInTheDocument()

    for (const shape of AREA_GEOMETRY_SHAPES) {
      await chooseShape(user, AREA_GEOMETRY_SHAPE_ENTRIES[shape].label)
      expect(screen.queryByText(/Unexpected Application Error/i)).not.toBeInTheDocument()
      const preview = screen.getByText('Preview').closest('.ui-panel')
      expect(preview).toHaveTextContent(/Saving Throw/i)
      expect(preview).not.toHaveTextContent(/-foot/)
    }

    await chooseShape(user, 'Sphere')
    await chooseAreaDistance(user, 'Radius', AREA_GEOMETRY_DISTANCE_FEET[3]!)
    expect(screen.getByText('Preview').closest('.ui-panel')).toHaveTextContent(/20-foot/)

    const radiusControl = screen.getByRole('combobox', { name: 'Radius value' })
    await user.click(radiusControl)
    await user.click(within(document.body).getByRole('option', { name: 'Custom' }))
    const customRadius = screen.getByRole('spinbutton', { name: 'Radius value' })
    await user.clear(customRadius)
    await user.type(customRadius, '25')
    expect(screen.getByText('Preview').closest('.ui-panel')).toHaveTextContent(/25-foot/)

    await chooseShape(user, 'Cone')
    expect(screen.getByText('Preview').closest('.ui-panel')).not.toHaveTextContent(/-foot/)
    expect(
      publishIssuePaths(formRef.current!.getValues()).some((path) => path.includes('areaOfEffect')),
    ).toBe(true)

    await chooseShape(user, 'Line')
    expect(screen.getByRole('combobox', { name: 'Length value' })).toBeInTheDocument()
    expect(screen.queryByRole('combobox', { name: 'Radius value' })).not.toBeInTheDocument()
    await chooseAreaDistance(user, 'Length', 30)
    expect(screen.getByText('Preview').closest('.ui-panel')).not.toHaveTextContent(/Line/)
    await chooseAreaDistance(user, 'Width', 5)
    expect(screen.getByText('Preview').closest('.ui-panel')).toHaveTextContent(/Line/)
    expect(
      publishIssuePaths(formRef.current!.getValues()).some((path) => path.includes('areaOfEffect')),
    ).toBe(false)

    await chooseShape(user, 'Cylinder')
    await chooseAreaDistance(user, 'Radius', 10)
    expect(screen.getByText('Preview').closest('.ui-panel')).not.toHaveTextContent(/-foot/)
    await chooseAreaDistance(user, 'Height', AREA_GEOMETRY_DISTANCE_FEET.at(-1)!)
    expect(screen.getByText('Preview').closest('.ui-panel')).toHaveTextContent(/Cylinder/)
    expect(
      publishIssuePaths(formRef.current!.getValues()).some((path) => path.includes('areaOfEffect')),
    ).toBe(false)
  })
})
