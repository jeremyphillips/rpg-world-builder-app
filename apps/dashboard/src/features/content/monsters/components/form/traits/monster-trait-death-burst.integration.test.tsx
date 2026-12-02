/**
 * @vitest-environment jsdom
 */
import { useEffect } from 'react'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  AREA_GEOMETRY_DISTANCE_FEET,
  AREA_GEOMETRY_SHAPE_ENTRIES,
  AREA_GEOMETRY_SHAPES,
  getDistanceUnitAbbrev,
  getResolutionOutcomeResultLabel,
  getResolutionRepeatSaveFailureTierLabel,
  registerSaveMechanicalDescriptors,
  resolutionEffectIdSchema,
  savingThrowResolutionDraftSchema,
} from '@rpg/contracts'
import { FormProvider, useFieldArray, useForm, type UseFormReturn } from 'react-hook-form'
import { beforeAll, describe, expect, it } from 'vitest'

import { buildSeedDamageTypeVocabulary } from '@/features/vocabulary'

import {
  SHARED_OUTCOME_ADD_LABEL,
  SHARED_OUTCOME_REMOVE_LABEL,
  SHARED_OUTCOME_RULES_TEXT_LABEL,
} from '../../../../lib/forms/mechanics/failed-or-success-save-authoring-copy'
import {
  REPEAT_SAVE_ADD_LABEL,
  REPEAT_SAVE_REMOVE_LABEL,
} from '../../../../lib/forms/mechanics/repeat-save-authoring-copy'
import {
  defaultRepeatSaveShell,
  readSavingThrowOutcomes,
  withSavingThrowRepeatSave,
} from '../../../../lib/forms/mechanics/saving-throw-outcomes'
import {
  TRAIT_PRESET_RESOLUTION_OUTCOMES_PATH,
  TRAIT_PRESET_RESOLUTION_REPEAT_PATH,
  TRAIT_PRESET_RESOLUTION_SECOND_FAILURE_EFFECTS_PATH,
} from '../../../../lib/creature-traits/trait-preset-save-outcomes'
import {
  EFFECT_ADD_LABEL,
  EFFECT_DAMAGE_LABEL,
} from '../../../../lib/effects/effect-authoring-copy'
import { hydrateMonsterTraitFormRow } from '../../../lib/traits/monster-trait-form-hydration'
import { makeContentFormCtx } from '../../../../lib/fixtures/content-form-ctx'
import { monsterFormTestValues } from '../../../lib/monster-form-test-values'
import {
  buildMonsterInput,
  resolveMonsterCreateDefaultValues,
  type MonsterFormValues,
} from '../../../lib/monster-form-values'
import { resolveTraitStatBlockRulesFacingForFormRow } from '../../../lib/presentation/resolve-trait-stat-block-rules-facing'
import { normalizeMonsterFormValues } from '../../../lib/normalize-monster-form-values'
import type { ContentFormCtx } from '../../../../lib/forms/registry/content-form-registry'
import { MonsterTraitsEditor } from './traits-editor'

beforeAll(() => {
  registerSaveMechanicalDescriptors()
  if (!HTMLElement.prototype.hasPointerCapture) {
    HTMLElement.prototype.hasPointerCapture = () => false
    HTMLElement.prototype.setPointerCapture = () => {}
    HTMLElement.prototype.releasePointerCapture = () => {}
  }
  if (!HTMLElement.prototype.scrollIntoView) {
    HTMLElement.prototype.scrollIntoView = () => {}
  }
})

const traitFacingHost = {
  name: 'Magmin',
  movement: [{ mode: 'walk' as const, feet: 30 as const }],
}

function Host({
  values,
  formRef,
  traitsMoveRef,
  formCtx,
}: {
  values?: MonsterFormValues
  formRef?: { current: UseFormReturn<MonsterFormValues> | null }
  traitsMoveRef?: { current: ((from: number, to: number) => void) | null }
  formCtx?: ContentFormCtx
}) {
  const form = useForm<MonsterFormValues>({
    defaultValues: values ?? { ...resolveMonsterCreateDefaultValues(), name: 'Magmin' },
  })
  const { move: moveTrait } = useFieldArray({ control: form.control, name: 'traits' })
  useEffect(() => {
    if (formRef) formRef.current = form
  }, [form, formRef])
  useEffect(() => {
    if (traitsMoveRef) traitsMoveRef.current = moveTrait
  }, [moveTrait, traitsMoveRef])
  const ctx: ContentFormCtx =
    formCtx ??
    ({
      entityCatalogLayer: 'homebrew',
      damageTypeVocabulary: buildSeedDamageTypeVocabulary(),
    } as ContentFormCtx)
  return (
    <FormProvider {...form}>
      <MonsterTraitsEditor ctx={ctx} />
    </FormProvider>
  )
}

function previewPanel() {
  return screen.getByText('Preview').closest('.ui-panel')
}

function expectLeadPreview() {
  const preview = previewPanel()
  expect(preview).toHaveTextContent(/explodes when it dies/i)
}

async function acquireDeathBurst(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: 'Add' }))
  await user.click(
    screen.getByRole('menuitem', {
      name: /Death Burst, 2 options/i,
    }),
  )
  await user.click(screen.getByRole('menuitem', { name: /Custom configuration/i }))
  await waitFor(() => {
    expect(screen.getByRole('group', { name: /Saving throw/i })).toBeInTheDocument()
  })
}

async function acquireFlyby(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: 'Add' }))
  await user.click(screen.getByRole('menuitem', { name: /Flyby/ }))
}

async function selectDeathBurstRow(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getAllByRole('button', { name: /Death Burst/ })[0]!)
}

function deathBurstTraitIndex(form: UseFormReturn<MonsterFormValues>): number {
  const traits = form.getValues('traits') ?? []
  return traits.findIndex(
    (trait) =>
      trait &&
      typeof trait === 'object' &&
      'definitionId' in trait &&
      (trait as { definitionId?: string }).definitionId === 'death-burst',
  )
}

async function addFailedSaveDamage(user: ReturnType<typeof userEvent.setup>) {
  const failedGroup = screen.getByRole('group', {
    name: new RegExp(getResolutionOutcomeResultLabel('failed-save'), 'i'),
  })
  await user.click(within(failedGroup).getByRole('button', { name: EFFECT_ADD_LABEL }))
  await user.click(await screen.findByRole('menuitem', { name: EFFECT_DAMAGE_LABEL }))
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

function traitResolutionPath(traitIndex: number, suffix: string): string {
  return `traits.${traitIndex}.${suffix}`
}

function secondFailureGroup() {
  return screen.getByRole('group', {
    name: new RegExp(`^${getResolutionRepeatSaveFailureTierLabel('secondFailure')}`, 'i'),
  })
}

describe('death burst trait save disclosure', () => {
  it('opens the saving throw group on acquisition and omits save after remove', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    render(<Host formRef={formRef} formCtx={makeContentFormCtx({ rulesetId: 'srd-cc-5.2.1' })} />)

    await acquireDeathBurst(user)

    expect(screen.queryByRole('button', { name: 'Add saving throw' })).not.toBeInTheDocument()
    expect(screen.getByRole('group', { name: /Saving throw/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Remove saving throw' })).toBeInTheDocument()
    expect(formRef.current?.getValues('traits.0')).toMatchObject({
      definitionId: 'death-burst',
      resolution: {
        method: {
          kind: 'saving-throw',
          ability: 'dex',
          dcSource: { kind: 'fixed', dc: 15 },
        },
        effects: [],
        outcomes: [
          { result: 'failed-save', effects: [] },
          { result: 'successful-save', effects: [] },
        ],
      },
    })
    expectLeadPreview()

    await user.click(screen.getByRole('button', { name: 'Remove saving throw' }))
    await waitFor(() => {
      expect(formRef.current?.getValues('traits.0.resolution')).toBeUndefined()
    })
    expect(screen.getByRole('button', { name: 'Add saving throw' })).toBeInTheDocument()
    expectLeadPreview()

    const normalized = normalizeMonsterFormValues(formRef.current!.getValues(), {
      intent: 'publish',
      mode: 'create',
    })
    const traits = normalized.traits as Record<string, unknown>[] | undefined
    expect(traits?.[0]).toMatchObject({ id: expect.any(String), definitionId: 'death-burst' })
    expect(traits?.[0]).not.toHaveProperty('resolution')

    const roundTrip = monsterFormTestValues({
      name: 'Magmin',
      traits: traits as MonsterFormValues['traits'],
    })
    expect(roundTrip.traits?.[0]).not.toHaveProperty('resolution')

    await user.click(screen.getByRole('button', { name: 'Add saving throw' }))
    await waitFor(() => {
      expect(screen.getByRole('group', { name: /Saving throw/i })).toBeInTheDocument()
    })
    expect(formRef.current?.getValues('traits.0.resolution')).toMatchObject({
      selectionMode: 'self',
      areaOfEffect: { shape: 'emanation' },
      method: { kind: 'saving-throw' },
      effects: [],
      outcomes: [
        { result: 'failed-save', effects: [] },
        { result: 'successful-save', effects: [] },
      ],
    })
    expectLeadPreview()
  })

  it('previews only the lead sentence for an incomplete save and blocks publish', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    render(<Host formRef={formRef} formCtx={makeContentFormCtx({ rulesetId: 'srd-cc-5.2.1' })} />)

    await acquireDeathBurst(user)

    const facing = resolveTraitStatBlockRulesFacingForFormRow({
      row: formRef.current!.getValues('traits.0'),
      monster: traitFacingHost,
    })
    expect(facing?.proseText).toBe('The magmin explodes when it dies.')
    expect(facing?.proseText).not.toMatch(/Saving Throw/i)
    expectLeadPreview()

    expect(() => buildMonsterInput(formRef.current!.getValues(), undefined, 'publish')).toThrow()
  })

  it('does not rehydrate save after reload when save was removed before publish', () => {
    const published = {
      id: 'burst',
      definitionId: 'death-burst' as const,
    }
    const hydrated = hydrateMonsterTraitFormRow(published)
    expect(hydrated).toMatchObject(published)
    expect(hydrated).not.toHaveProperty('resolution')
  })

  it('atomically links failed-save damage on the trait row without root save writes', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    render(<Host formRef={formRef} formCtx={makeContentFormCtx({ rulesetId: 'srd-cc-5.2.1' })} />)

    await acquireDeathBurst(user)

    const failedGroup = screen.getByRole('group', {
      name: new RegExp(getResolutionOutcomeResultLabel('failed-save'), 'i'),
    })
    await user.click(within(failedGroup).getByRole('button', { name: EFFECT_ADD_LABEL }))
    await user.click(await screen.findByRole('menuitem', { name: EFFECT_DAMAGE_LABEL }))

    await waitFor(() => {
      expect(formRef.current?.getValues('save')).toBeUndefined()
      const library = formRef.current?.getValues('traits.0.resolution.effects') as unknown[]
      expect(library).toHaveLength(1)
      const effectId = (library[0] as { id?: string }).id
      expect(typeof effectId).toBe('string')

      const outcomes = readSavingThrowOutcomes(
        formRef.current!.getValues('traits.0.resolution.outcomes'),
      )
      const failed = outcomes.find((outcome) => outcome.result === 'failed-save')
      const success = outcomes.find((outcome) => outcome.result === 'successful-save')
      expect(failed?.effects).toEqual([{ kind: 'effect-reference', effectId, amount: 'full' }])
      expect(success?.effects).toEqual([{ kind: 'effect-reference', effectId, amount: 'none' }])
    })
    expect(within(failedGroup).getByRole('combobox', { name: 'Type' })).toBeInTheDocument()
    expect(
      within(failedGroup).getByRole('spinbutton', { name: /number of dice/i }),
    ).toBeInTheDocument()
    expectLeadPreview()
  })

  it('previews a Magmin-style death burst save clause when the save is complete', () => {
    const values = resolveMonsterCreateDefaultValues()
    values.name = 'Magmin'
    const fireEffectId = resolutionEffectIdSchema.parse('fire')
    values.traits = [
      {
        id: 'burst',
        definitionId: 'death-burst',
        resolution: savingThrowResolutionDraftSchema.parse({
          selectionMode: 'self',
          method: {
            kind: 'saving-throw',
            ability: 'dex',
            dcSource: { kind: 'fixed', dc: 11 },
          },
          areaOfEffect: { shape: 'emanation', radius: { value: 10, unit: 'ft' } },
          effects: [
            {
              id: fireEffectId,
              kind: 'damage',
              roll: { dice: { count: 2, faces: 6 } },
              damageType: 'fire',
            },
          ],
          outcomes: [
            {
              result: 'failed-save',
              effects: [{ kind: 'effect-reference', effectId: fireEffectId, amount: 'full' }],
            },
            {
              result: 'successful-save',
              effects: [{ kind: 'effect-reference', effectId: fireEffectId, amount: 'half' }],
            },
          ],
        }),
      },
    ] as unknown as MonsterFormValues['traits']

    render(<Host values={values} formCtx={makeContentFormCtx({ rulesetId: 'srd-cc-5.2.1' })} />)

    const preview = screen.getByText('Preview').closest('.ui-panel')
    expect(preview).toHaveTextContent('Death Burst')
    expect(preview).toHaveTextContent(/Dexterity Saving Throw/i)
    expect(preview).toHaveTextContent(/DC 11/i)
    expect(preview).toHaveTextContent(/Fire damage/i)
    expect(preview).toHaveTextContent(/Half damage/i)

    const facing = resolveTraitStatBlockRulesFacingForFormRow({
      row: values.traits[0]!,
      monster: traitFacingHost,
    })
    expect(facing?.proseText).toContain('Dexterity Saving Throw')
  })

  it('keeps the saving throw group open on reset with save defaults and omits save after reset without save', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    render(<Host formRef={formRef} formCtx={makeContentFormCtx({ rulesetId: 'srd-cc-5.2.1' })} />)

    await acquireDeathBurst(user)
    expect(screen.getByRole('group', { name: /Saving throw/i })).toBeInTheDocument()

    const withSaveDefaults = formRef.current!.getValues()
    act(() => {
      formRef.current!.reset(withSaveDefaults)
    })
    expect(screen.queryByRole('button', { name: 'Add saving throw' })).not.toBeInTheDocument()
    expect(screen.getByRole('group', { name: /Saving throw/i })).toBeInTheDocument()
    expect(formRef.current?.getValues('traits.0.resolution')).toMatchObject({
      selectionMode: 'self',
      areaOfEffect: { shape: 'emanation' },
      method: { kind: 'saving-throw' },
      effects: [],
      outcomes: [
        { result: 'failed-save', effects: [] },
        { result: 'successful-save', effects: [] },
      ],
    })

    await user.click(screen.getByRole('button', { name: 'Remove saving throw' }))
    await waitFor(() => {
      expect(formRef.current?.getValues('traits.0.resolution')).toBeUndefined()
    })

    const withoutSaveDefaults = formRef.current!.getValues()
    act(() => {
      formRef.current!.reset(withoutSaveDefaults)
    })
    expect(screen.getByRole('button', { name: 'Add saving throw' })).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: /Saving throw/i })).not.toBeInTheDocument()
    expect(formRef.current?.getValues('traits.0.resolution')).toBeUndefined()
  })

  it('scopes failed-save damage to the death burst row when another trait is present', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    render(<Host formRef={formRef} formCtx={makeContentFormCtx({ rulesetId: 'srd-cc-5.2.1' })} />)

    await acquireDeathBurst(user)
    await acquireFlyby(user)
    await selectDeathBurstRow(user)

    await addFailedSaveDamage(user)

    await waitFor(() => {
      expect(formRef.current?.getValues('save')).toBeUndefined()
      const burstIndex = deathBurstTraitIndex(formRef.current!)
      expect(burstIndex).toBeGreaterThanOrEqual(0)
      const library = formRef.current?.getValues(
        `traits.${burstIndex}.resolution.effects`,
      ) as unknown[]
      expect(library).toHaveLength(1)
      const effectId = (library[0] as { id?: string }).id
      expect(typeof effectId).toBe('string')

      const traits = formRef.current!.getValues('traits') ?? []
      const otherTraits = traits.filter((_, index) => index !== burstIndex)
      for (const row of otherTraits) {
        expect(row).not.toHaveProperty('resolution')
      }

      const outcomes = readSavingThrowOutcomes(
        formRef.current!.getValues(`traits.${burstIndex}.resolution.outcomes`),
      )
      const failed = outcomes.find((outcome) => outcome.result === 'failed-save')
      const success = outcomes.find((outcome) => outcome.result === 'successful-save')
      expect(failed?.effects).toEqual([{ kind: 'effect-reference', effectId, amount: 'full' }])
      expect(success?.effects).toEqual([{ kind: 'effect-reference', effectId, amount: 'none' }])
    })
    expectLeadPreview()
  })

  it('keeps death burst save scoping after the trait row index changes via field-array move', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    const traitsMoveRef: { current: ((from: number, to: number) => void) | null } = {
      current: null,
    }
    render(
      <Host
        formRef={formRef}
        traitsMoveRef={traitsMoveRef}
        formCtx={makeContentFormCtx({ rulesetId: 'srd-cc-5.2.1' })}
      />,
    )

    await acquireDeathBurst(user)
    await acquireFlyby(user)
    expect(formRef.current!.getValues('traits.0')).toMatchObject({ definitionId: 'death-burst' })
    expect(formRef.current!.getValues('traits.1')).toMatchObject({ definitionId: 'flyby' })

    act(() => {
      traitsMoveRef.current!(0, 1)
    })
    await waitFor(() => {
      expect(formRef.current!.getValues('traits.0')).toMatchObject({ definitionId: 'flyby' })
      expect(formRef.current!.getValues('traits.1')).toMatchObject({ definitionId: 'death-burst' })
    })

    await selectDeathBurstRow(user)
    await addFailedSaveDamage(user)

    await waitFor(() => {
      expect(formRef.current?.getValues('save')).toBeUndefined()
      const burstIndex = deathBurstTraitIndex(formRef.current!)
      expect(burstIndex).toBe(1)

      const library = formRef.current?.getValues('traits.1.resolution.effects') as unknown[]
      expect(library).toHaveLength(1)
      const effectId = (library[0] as { id?: string }).id
      expect(typeof effectId).toBe('string')
      expect(formRef.current?.getValues('traits.0.resolution')).toBeUndefined()

      const outcomes = readSavingThrowOutcomes(
        formRef.current!.getValues('traits.1.resolution.outcomes'),
      )
      const failed = outcomes.find((outcome) => outcome.result === 'failed-save')
      const success = outcomes.find((outcome) => outcome.result === 'successful-save')
      expect(failed?.effects).toEqual([{ kind: 'effect-reference', effectId, amount: 'full' }])
      expect(success?.effects).toEqual([{ kind: 'effect-reference', effectId, amount: 'none' }])
    })
    expectLeadPreview()
  })

  it('removes the library definition and every outcome reference when failed-save damage is removed', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    render(<Host formRef={formRef} formCtx={makeContentFormCtx({ rulesetId: 'srd-cc-5.2.1' })} />)

    await acquireDeathBurst(user)
    await addFailedSaveDamage(user)

    let effectId: string | undefined
    await waitFor(() => {
      const library = formRef.current?.getValues('traits.0.resolution.effects') as unknown[]
      expect(library).toHaveLength(1)
      effectId = (library[0] as { id?: string }).id
      expect(typeof effectId).toBe('string')
    })

    const failedGroup = screen.getByRole('group', {
      name: new RegExp(getResolutionOutcomeResultLabel('failed-save'), 'i'),
    })
    await user.click(within(failedGroup).getByRole('button', { name: /^Remove Damage/i }))

    await waitFor(() => {
      const library = formRef.current?.getValues('traits.0.resolution.effects') as unknown[]
      expect(library).toHaveLength(0)

      const outcomes = readSavingThrowOutcomes(
        formRef.current!.getValues('traits.0.resolution.outcomes'),
      )
      const failed = outcomes.find((outcome) => outcome.result === 'failed-save')
      const success = outcomes.find((outcome) => outcome.result === 'successful-save')
      expect(failed?.effects).toEqual([])
      expect(success?.effects).toEqual([])

      const allEffects = JSON.stringify(formRef.current!.getValues())
      expect(allEffects).not.toContain(effectId!)
    })
    expectLeadPreview()
  })
})

describe('death burst structured save mechanics (Phase 7)', () => {
  it('seeds emanation area without radius by default', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    render(<Host formRef={formRef} formCtx={makeContentFormCtx({ rulesetId: 'srd-cc-5.2.1' })} />)

    await acquireDeathBurst(user)

    const areaFromSelfGroup = screen.getByRole('group', { name: /Area from self/i })
    expect(within(areaFromSelfGroup).getByRole('combobox', { name: 'Shape' })).toBeInTheDocument()

    const area = formRef.current?.getValues('traits.0.resolution.areaOfEffect') as {
      shape?: string
      radius?: { value?: number; unit?: string }
    }
    expect(area).toMatchObject({ shape: 'emanation' })
    expect(area?.radius?.value).toBeUndefined()
  })

  it('survives area shape changes without crashing', async () => {
    const user = userEvent.setup()
    render(<Host formCtx={makeContentFormCtx({ rulesetId: 'srd-cc-5.2.1' })} />)

    await acquireDeathBurst(user)

    const shapeControl = screen.getByRole('combobox', { name: 'Shape' })
    for (const shape of AREA_GEOMETRY_SHAPES) {
      if (shape === 'emanation') continue
      await user.click(shapeControl)
      await user.click(
        within(document.body).getByRole('option', {
          name: AREA_GEOMETRY_SHAPE_ENTRIES[shape].label,
        }),
      )
      expect(screen.queryByText(/Unexpected Application Error/i)).not.toBeInTheDocument()
    }
  })

  it('adds, removes, and re-adds shared outcome', async () => {
    const user = userEvent.setup()
    render(<Host formCtx={makeContentFormCtx({ rulesetId: 'srd-cc-5.2.1' })} />)

    await acquireDeathBurst(user)

    await user.click(screen.getByRole('button', { name: SHARED_OUTCOME_ADD_LABEL }))
    expect(
      screen.getByRole('group', {
        name: new RegExp(getResolutionOutcomeResultLabel('failed-or-successful-save'), 'i'),
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('textbox', { name: SHARED_OUTCOME_RULES_TEXT_LABEL }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: SHARED_OUTCOME_REMOVE_LABEL }))
    await waitFor(() => {
      expect(screen.getByRole('button', { name: SHARED_OUTCOME_ADD_LABEL })).toBeInTheDocument()
      expect(
        screen.queryByRole('textbox', { name: SHARED_OUTCOME_RULES_TEXT_LABEL }),
      ).not.toBeInTheDocument()
    })

    await user.click(screen.getByRole('button', { name: SHARED_OUTCOME_ADD_LABEL }))
    await waitFor(() => {
      expect(screen.getByRole('textbox', { name: SHARED_OUTCOME_RULES_TEXT_LABEL })).toBeVisible()
    })
  })

  it('wraps first-tier effects in First failure when repeat is open', async () => {
    const user = userEvent.setup()
    render(<Host formCtx={makeContentFormCtx({ rulesetId: 'srd-cc-5.2.1' })} />)

    await acquireDeathBurst(user)

    const failedGroup = screen.getByRole('group', {
      name: new RegExp(getResolutionOutcomeResultLabel('failed-save'), 'i'),
    })
    expect(
      within(failedGroup).queryByRole('group', {
        name: new RegExp(`^${getResolutionRepeatSaveFailureTierLabel('firstFailure')}`, 'i'),
      }),
    ).not.toBeInTheDocument()

    await user.click(within(failedGroup).getByRole('button', { name: REPEAT_SAVE_ADD_LABEL }))

    const firstFailureGroup = within(failedGroup).getByRole('group', {
      name: new RegExp(`^${getResolutionRepeatSaveFailureTierLabel('firstFailure')}`, 'i'),
    })
    expect(within(firstFailureGroup).getByRole('button', { name: EFFECT_ADD_LABEL })).toBeVisible()
    expect(secondFailureGroup()).toBeInTheDocument()
  })

  it('offers repeat save before any condition effect on first failure', async () => {
    const user = userEvent.setup()
    render(<Host formCtx={makeContentFormCtx({ rulesetId: 'srd-cc-5.2.1' })} />)

    await acquireDeathBurst(user)

    const failedGroup = screen.getByRole('group', {
      name: new RegExp(getResolutionOutcomeResultLabel('failed-save'), 'i'),
    })
    expect(within(failedGroup).getByRole('button', { name: REPEAT_SAVE_ADD_LABEL })).toBeVisible()
  })

  it('persists emanation radius with contract unit chrome', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    render(<Host formRef={formRef} formCtx={makeContentFormCtx({ rulesetId: 'srd-cc-5.2.1' })} />)

    await acquireDeathBurst(user)

    const feetAbbrev = getDistanceUnitAbbrev('ft')
    expect(screen.getByRole('combobox', { name: 'Radius unit' })).toHaveTextContent(feetAbbrev)

    await chooseAreaDistance(user, 'Radius', AREA_GEOMETRY_DISTANCE_FEET[2]!)
    await waitFor(() => {
      expect(formRef.current?.getValues('traits.0.resolution.areaOfEffect')).toMatchObject({
        shape: 'emanation',
        radius: { value: AREA_GEOMETRY_DISTANCE_FEET[2], unit: 'ft' },
      })
    })
  })

  it('clears repeat save and second-failure effects when repeat is removed', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    render(<Host formRef={formRef} formCtx={makeContentFormCtx({ rulesetId: 'srd-cc-5.2.1' })} />)

    await acquireDeathBurst(user)

    const failedGroup = screen.getByRole('group', {
      name: new RegExp(getResolutionOutcomeResultLabel('failed-save'), 'i'),
    })
    await user.click(within(failedGroup).getByRole('button', { name: REPEAT_SAVE_ADD_LABEL }))
    expect(secondFailureGroup()).toBeInTheDocument()

    const outcomesPath = traitResolutionPath(0, TRAIT_PRESET_RESOLUTION_OUTCOMES_PATH)
    act(() => {
      const form = formRef.current!
      const outcomes = readSavingThrowOutcomes(form.getValues(outcomesPath))
      form.setValue(
        outcomesPath,
        withSavingThrowRepeatSave(outcomes, {
          ...defaultRepeatSaveShell(),
          secondFailure: { effects: [{ kind: 'note', description: 'Second failure note' }] },
        }),
      )
      form.setValue(traitResolutionPath(0, TRAIT_PRESET_RESOLUTION_SECOND_FAILURE_EFFECTS_PATH), [
        { kind: 'note', description: 'Second failure note' },
      ])
    })

    await user.click(within(failedGroup).getByRole('button', { name: REPEAT_SAVE_REMOVE_LABEL }))
    const repeatConfirm = await screen.findByRole('alertdialog', { name: /Remove repeat save/i })
    await user.click(within(repeatConfirm).getByRole('button', { name: 'Remove' }))

    await waitFor(() => {
      const outcomes = readSavingThrowOutcomes(
        formRef.current!.getValues(traitResolutionPath(0, TRAIT_PRESET_RESOLUTION_OUTCOMES_PATH)),
      )
      const failed = outcomes.find((outcome) => outcome.result === 'failed-save')
      expect(failed?.repeatSave).toBeUndefined()
      expect(
        formRef.current?.getValues(traitResolutionPath(0, TRAIT_PRESET_RESOLUTION_REPEAT_PATH)),
      ).toBeUndefined()
      expect(
        formRef.current?.getValues(
          traitResolutionPath(0, TRAIT_PRESET_RESOLUTION_SECOND_FAILURE_EFFECTS_PATH),
        ),
      ).toBeUndefined()

      expect(within(failedGroup).getByRole('button', { name: REPEAT_SAVE_ADD_LABEL })).toBeVisible()
      expect(
        screen.queryByRole('group', {
          name: new RegExp(`^${getResolutionRepeatSaveFailureTierLabel('secondFailure')}`, 'i'),
        }),
      ).not.toBeInTheDocument()
    })
  })
})
